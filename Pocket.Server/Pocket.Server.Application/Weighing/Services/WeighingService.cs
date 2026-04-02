using System;
using Pocket.Server.Application.Weighing.Dtos;
using Pocket.Server.Core.Models;
using Pocket.Server.EntityFramework.Core;
using WeighingRecordEntity = Pocket.Server.EntityFramework.Core.Entities.WeighingRecord;
using WeighingDetailEntity = Pocket.Server.EntityFramework.Core.Entities.WeighingDetail;
using WeighingTaskEntity = Pocket.Server.EntityFramework.Core.Entities.WeighingTask;
using FormulaEntity = Pocket.Server.EntityFramework.Core.Entities.Formula;
using FormulaDyeEntity = Pocket.Server.EntityFramework.Core.Entities.FormulaDye;
using MaterialEntity = Pocket.Server.EntityFramework.Core.Entities.Material;
using ContractColorEntity = Pocket.Server.EntityFramework.Core.Entities.ContractColor;

namespace Pocket.Server.Application.Weighing.Services;

/// <summary>
/// 称料服务实现 — 从处方生成称料单/状态更新/助剂称量任务
/// </summary>
public class WeighingService : IWeighingService, IScoped
{
    private readonly IRepository<WeighingRecordEntity> _recordRepository;
    private readonly IRepository<WeighingDetailEntity> _detailRepository;
    private readonly IRepository<WeighingTaskEntity> _taskRepository;
    private readonly IRepository<FormulaEntity> _formulaRepository;
    private readonly IRepository<FormulaDyeEntity> _dyeRepository;
    private readonly IRepository<MaterialEntity> _materialRepository;
    private readonly IRepository<ContractColorEntity> _colorRepository;
    private readonly DefaultDbContext _dbContext;

    public WeighingService(
        IRepository<WeighingRecordEntity> recordRepository,
        IRepository<WeighingDetailEntity> detailRepository,
        IRepository<WeighingTaskEntity> taskRepository,
        IRepository<FormulaEntity> formulaRepository,
        IRepository<FormulaDyeEntity> dyeRepository,
        IRepository<MaterialEntity> materialRepository,
        IRepository<ContractColorEntity> colorRepository,
        DefaultDbContext dbContext)
    {
        _recordRepository = recordRepository;
        _detailRepository = detailRepository;
        _taskRepository = taskRepository;
        _formulaRepository = formulaRepository;
        _dyeRepository = dyeRepository;
        _materialRepository = materialRepository;
        _colorRepository = colorRepository;
        _dbContext = dbContext;
    }

    public long GenerateFromFormula(long formulaId)
    {
        var formula = _formulaRepository.AsQueryable(false)
            .FirstOrDefault(f => f.Id == formulaId && !f.IsDeleted);

        if (formula == null)
            throw Oops.Oh("处方不存在");

        if (formula.Status != 2)
            throw Oops.Oh("只有已投入生产的处方才能生成称料单");

        var dyes = _dyeRepository.AsQueryable(false)
            .Where(d => d.FormulaId == formulaId)
            .ToList();

        if (dyes.Count == 0)
            throw Oops.Oh("处方没有染料明细，无法生成称料单");

        // 重试机制：DocumentNo 唯一索引冲突时自动重试
        const int maxRetries = 3;
        for (int attempt = 0; attempt < maxRetries; attempt++)
        {
            var documentNo = GenerateDocumentNo("CL");

            using var transaction = _dbContext.Database.BeginTransaction();
            try
            {
                var record = new WeighingRecordEntity
                {
                    DocumentNo = documentNo,
                    FormulaId = formulaId,
                    ColorId = formula.ColorId,
                    DisplayQty = formula.Volume,
                    ActualQty = dyes.Sum(d => d.Usage),
                    Status = 0,
                    SubmitTime = DateTimeOffset.Now
                };
                _recordRepository.Insert(record);
                _dbContext.SaveChanges();

                foreach (var dye in dyes)
                {
                    var detail = new WeighingDetailEntity
                    {
                        DocumentNo = documentNo,
                        MaterialId = dye.MaterialId,
                        Concentration = dye.Concentration,
                        PlannedQty = dye.Usage
                    };
                    _detailRepository.Insert(detail);
                }

                _dbContext.SaveChanges();
                transaction.Commit();
                return record.Id;
            }
            catch (Exception ex) when (IsDuplicateKeyException(ex) && attempt < maxRetries - 1)
            {
                transaction.Rollback();
                // 重试：重新生成编号
            }
            catch
            {
                transaction.Rollback();
                throw;
            }
        }

        throw Oops.Oh("生成称料单号失败，请重试");
    }

    public void UpdateStatus(long id, int status)
    {
        var record = GetRecordOrThrow(id);

        var validStatuses = new[] { -9, -1, 0, 1, 2 };
        if (!validStatuses.Contains(status))
            throw Oops.Oh($"无效的称料状态：{status}");

        record.Status = status;

        if (status == 2)
            record.CompleteTime = DateTimeOffset.Now;

        _recordRepository.Update(record);
        _dbContext.SaveChanges();
    }

    public PageOutput<WeighingRecordOutput> GetList(WeighingRecordQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);

        // I2 修复：移除多余的 AsQueryable() 调用
        var query = _recordRepository.AsQueryable(false);

        if (input.Status.HasValue)
            query = query.Where(r => r.Status == input.Status.Value);

        var total = query.Count();
        var records = query
            .OrderByDescending(r => r.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        // I3 修复：批量查询关联的处方和色位，填充 OrderNo 和 ColorName
        var formulaLookup = BuildFormulaColorLookup(records.Select(r => r.FormulaId).Distinct().ToList());

        var items = records.Select(r => MapToRecordOutput(r, formulaLookup)).ToList();

        return PageOutput<WeighingRecordOutput>.Create(pageNumber, pageSize, total, items);
    }

    public WeighingRecordOutput GetById(long id)
    {
        var record = _recordRepository.AsQueryable(false)
            .FirstOrDefault(r => r.Id == id);

        if (record == null)
            throw Oops.Oh("称料记录不存在");

        var details = _detailRepository.AsQueryable(false)
            .Where(d => d.DocumentNo == record.DocumentNo)
            .ToList();

        // 查询物料名称
        var materialIds = details.Select(d => d.MaterialId).Distinct().ToList();
        var materialNames = _materialRepository.AsQueryable(false)
            .Where(m => materialIds.Contains(m.Id))
            .ToDictionary(m => m.Id, m => m.Name);

        // I3 修复：查询关联处方和色位，填充 OrderNo 和 ColorName
        var formulaLookup = BuildFormulaColorLookup(new List<long> { record.FormulaId });

        return MapToRecordDetailOutput(record, details, materialNames, formulaLookup);
    }

    public long CreateWeighingTask(WeighingTaskInput input)
    {
        if (string.IsNullOrWhiteSpace(input.OrderNo))
            throw Oops.Oh("订单号不能为空");
        if (input.ColorId <= 0)
            throw Oops.Oh("请选择色位");

        // 重试机制：WorkId 唯一索引冲突时自动重试
        const int maxRetries = 3;
        for (int attempt = 0; attempt < maxRetries; attempt++)
        {
            var workId = GenerateDocumentNo("ZZ");

            var task = new WeighingTaskEntity
            {
                WorkId = workId,
                OrderNo = input.OrderNo,
                ColorId = input.ColorId,
                ColorName = input.ColorName,
                EquipmentName = input.EquipmentName,
                PlanQty = input.PlanQty,
                BinQuantities = input.BinQuantities,
                Status = 0,
                PrintCount = 0,
                SubmitTime = DateTimeOffset.Now
            };

            try
            {
                _taskRepository.Insert(task);
                _dbContext.SaveChanges();
                return task.Id;
            }
            catch (Exception ex) when (IsDuplicateKeyException(ex) && attempt < maxRetries - 1)
            {
                // 重试：重新生成编号
            }
        }

        throw Oops.Oh("生成工单号失败，请重试");
    }

    public List<WeighingTaskOutput> GetRecentTasks(int count)
    {
        count = Math.Clamp(count, 1, 50);

        var tasks = _taskRepository.AsQueryable(false)
            .OrderByDescending(t => t.Id)
            .Take(count)
            .ToList();

        return tasks.Select(MapToTaskOutput).ToList();
    }

    public WeighingTaskOutput GetPrintData(long id)
    {
        var task = _taskRepository.AsQueryable(false)
            .FirstOrDefault(t => t.Id == id);

        if (task == null)
            throw Oops.Oh("工单不存在");

        // 增加打印次数
        task.PrintCount++;
        _taskRepository.Update(task);
        _dbContext.SaveChanges();

        return MapToTaskOutput(task);
    }

    #region Private Methods

    private WeighingRecordEntity GetRecordOrThrow(long id)
    {
        var record = _recordRepository.AsQueryable(false).FirstOrDefault(r => r.Id == id);
        if (record == null)
            throw Oops.Oh("称料记录不存在");
        return record;
    }

    /// <summary>
    /// 判断是否为唯一索引冲突异常（MySQL Duplicate entry）
    /// </summary>
    private static bool IsDuplicateKeyException(Exception ex)
    {
        return ex.InnerException?.Message?.Contains("Duplicate entry") == true
            || ex.Message?.Contains("Duplicate entry") == true;
    }

    /// <summary>
    /// 批量查询处方关联的订单号和色名
    /// </summary>
    private Dictionary<long, (string OrderNo, string ColorName)> BuildFormulaColorLookup(List<long> formulaIds)
    {
        var formulas = _formulaRepository.AsQueryable(false)
            .Where(f => formulaIds.Contains(f.Id))
            .Select(f => new { f.Id, f.OrderNo, f.ColorId })
            .ToList();

        var colorIds = formulas.Select(f => f.ColorId).Distinct().ToList();
        var colorNames = _colorRepository.AsQueryable(false)
            .Where(c => colorIds.Contains(c.Id))
            .ToDictionary(c => c.Id, c => c.Name);

        return formulas.ToDictionary(
            f => f.Id,
            f => (f.OrderNo ?? "", colorNames.GetValueOrDefault(f.ColorId, "")));
    }

    /// <summary>
    /// 生成编号：前缀 + yyyyMMdd + 三位序号
    /// </summary>
    private string GenerateDocumentNo(string prefix)
    {
        var today = DateTime.Now.ToString("yyyyMMdd");
        var datePrefix = prefix + today;

        // 查询当天最大编号
        var datePrefixPattern = datePrefix + "%";
        var maxNo = prefix == "CL"
            ? _recordRepository.AsQueryable(false)
                .Where(r => EF.Functions.Like(r.DocumentNo, datePrefixPattern))
                .OrderByDescending(r => r.DocumentNo)
                .Select(r => r.DocumentNo)
                .FirstOrDefault()
            : _taskRepository.AsQueryable(false)
                .Where(t => EF.Functions.Like(t.WorkId, datePrefixPattern))
                .OrderByDescending(t => t.WorkId)
                .Select(t => t.WorkId)
                .FirstOrDefault();

        int sequence = 1;
        if (!string.IsNullOrEmpty(maxNo) && maxNo.Length > datePrefix.Length)
        {
            var seqStr = maxNo[datePrefix.Length..];
            if (int.TryParse(seqStr, out var currentSeq))
                sequence = currentSeq + 1;
        }

        return $"{datePrefix}{sequence:D3}";
    }

    private static string GetRecordStatusText(int status) => status switch
    {
        0 => "已发送",
        1 => "已接收",
        2 => "已完成",
        -1 => "终止",
        -9 => "撤回",
        _ => "未知"
    };

    private static WeighingRecordOutput MapToRecordOutput(
        WeighingRecordEntity r,
        Dictionary<long, (string OrderNo, string ColorName)> formulaLookup)
    {
        var info = formulaLookup.GetValueOrDefault(r.FormulaId);
        return new()
        {
            Id = r.Id,
            DocumentNo = r.DocumentNo,
            FormulaId = r.FormulaId,
            ColorId = r.ColorId,
            OrderNo = info.OrderNo,
            ColorName = info.ColorName,
            DisplayQty = r.DisplayQty,
            ActualQty = r.ActualQty,
            OperatorName = r.OperatorName,
            Status = r.Status,
            StatusText = GetRecordStatusText(r.Status),
            SubmitTime = r.SubmitTime,
            CompleteTime = r.CompleteTime
        };
    }

    private static WeighingRecordOutput MapToRecordDetailOutput(
        WeighingRecordEntity r,
        List<WeighingDetailEntity> details,
        Dictionary<long, string> materialNames,
        Dictionary<long, (string OrderNo, string ColorName)> formulaLookup)
    {
        var info = formulaLookup.GetValueOrDefault(r.FormulaId);
        return new()
        {
            Id = r.Id,
            DocumentNo = r.DocumentNo,
            FormulaId = r.FormulaId,
            ColorId = r.ColorId,
            OrderNo = info.OrderNo,
            ColorName = info.ColorName,
            DisplayQty = r.DisplayQty,
            ActualQty = r.ActualQty,
            OperatorName = r.OperatorName,
            Status = r.Status,
            StatusText = GetRecordStatusText(r.Status),
            SubmitTime = r.SubmitTime,
            CompleteTime = r.CompleteTime,
            Details = details.Select(d => new WeighingDetailOutput
            {
                Id = d.Id,
                MaterialId = d.MaterialId,
                MaterialName = materialNames.GetValueOrDefault(d.MaterialId, ""),
                Concentration = d.Concentration,
                PlannedQty = d.PlannedQty,
                ActualQty = d.ActualQty
            }).ToList()
        };
    }

    private static WeighingTaskOutput MapToTaskOutput(WeighingTaskEntity t) => new()
    {
        Id = t.Id,
        WorkId = t.WorkId,
        OrderNo = t.OrderNo,
        ColorId = t.ColorId,
        ColorName = t.ColorName,
        EquipmentName = t.EquipmentName,
        PlanQty = t.PlanQty,
        BinQuantities = t.BinQuantities,
        Status = t.Status,
        OperatorId = t.OperatorId,
        OperatorName = t.OperatorName,
        PrintCount = t.PrintCount,
        SubmitTime = t.SubmitTime,
        CreatedTime = t.CreatedTime.DateTime
    };

    #endregion
}
