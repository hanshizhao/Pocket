using Microsoft.EntityFrameworkCore;
using Pocket.Server.Application.Warehouse.Dtos;
using Pocket.Server.Core.Models;
using Pocket.Server.EntityFramework.Core;
using WarehouseEntryEntity = Pocket.Server.EntityFramework.Core.Entities.WarehouseEntry;
using ContractEntity = Pocket.Server.EntityFramework.Core.Entities.Contract;
using ContractColorEntity = Pocket.Server.EntityFramework.Core.Entities.ContractColor;

namespace Pocket.Server.Application.Warehouse.Services;

/// <summary>
/// 质检入库服务实现 — 入库 CRUD + ContractColor 累计数据自动回写
/// </summary>
public class WarehouseService : IWarehouseService, IScoped
{
    private readonly IRepository<WarehouseEntryEntity> _entryRepository;
    private readonly IRepository<ContractEntity> _contractRepository;
    private readonly IRepository<ContractColorEntity> _colorRepository;
    private readonly DefaultDbContext _dbContext;

    public WarehouseService(
        IRepository<WarehouseEntryEntity> entryRepository,
        IRepository<ContractEntity> contractRepository,
        IRepository<ContractColorEntity> colorRepository,
        DefaultDbContext dbContext)
    {
        _entryRepository = entryRepository;
        _contractRepository = contractRepository;
        _colorRepository = colorRepository;
        _dbContext = dbContext;
    }

    public long Create(WarehouseEntryInput input, string operatorName)
    {
        // 校验合同已审核（Status == 3）
        var contract = _contractRepository.AsQueryable(false)
            .FirstOrDefault(c => c.Id == input.ContractId && !c.IsDeleted);
        if (contract == null)
            throw Oops.Oh("合同不存在");
        if (contract.Status != 3)
            throw Oops.Oh("只有生产已审核（状态3）的合同才能进行质检入库");

        // 校验颜色属于该合同
        var color = _colorRepository.AsQueryable(false)
            .FirstOrDefault(cc => cc.Id == input.ColorId && cc.ContractId == input.ContractId);
        if (color == null)
            throw Oops.Oh("颜色不属于该合同");

        var entry = new WarehouseEntryEntity
        {
            ContractId = input.ContractId,
            OrderNo = contract.OrderNo,
            ColorId = input.ColorId,
            ColorName = color.Name,
            RollFirstGrade = input.RollFirstGrade,
            RollCount = input.RollCount,
            GradedProduct = input.GradedProduct,
            SeparateFabric = input.SeparateFabric,
            Rework = input.Rework,
            InternalTransfer = input.InternalTransfer,
            MillDowngrade = input.MillDowngrade,
            EdgeFabric = input.EdgeFabric,
            PendingRedye = input.PendingRedye,
            RedyeReason = input.RedyeReason,
            GradeReason = input.GradeReason,
            OperatorName = operatorName,
            EntryDate = input.EntryDate ?? DateTimeOffset.Now
        };

        // 事务保证：入库记录保存 + 累计回写原子性
        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            _entryRepository.Insert(entry);
            _dbContext.SaveChanges();

            // 自动回写 ContractColor 累计数据
            UpdateColorCumulative(input.ColorId);

            transaction.Commit();
            return entry.Id;
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public void Update(long id, WarehouseEntryInput input, string operatorName)
    {
        var entry = GetEntryOrThrow(id);

        // 禁止修改合同（入库记录绑定合同不可变更）
        if (entry.ContractId != input.ContractId)
            throw Oops.Oh("不允许修改入库记录所属合同");

        // 校验合同已审核
        var contract = _contractRepository.AsQueryable(false)
            .FirstOrDefault(c => c.Id == input.ContractId && !c.IsDeleted);
        if (contract == null)
            throw Oops.Oh("合同不存在");
        if (contract.Status != 3)
            throw Oops.Oh("只有生产已审核（状态3）的合同才能进行质检入库");

        // 校验颜色属于该合同
        var color = _colorRepository.AsQueryable(false)
            .FirstOrDefault(cc => cc.Id == input.ColorId && cc.ContractId == input.ContractId);
        if (color == null)
            throw Oops.Oh("颜色不属于该合同");

        var originalColorId = entry.ColorId;

        // ContractId 已验证不可变（上方已校验），OrderName 从合同获取
        entry.OrderNo = contract.OrderNo;
        entry.ColorId = input.ColorId;
        entry.ColorName = color.Name;
        entry.RollFirstGrade = input.RollFirstGrade;
        entry.RollCount = input.RollCount;
        entry.GradedProduct = input.GradedProduct;
        entry.SeparateFabric = input.SeparateFabric;
        entry.Rework = input.Rework;
        entry.InternalTransfer = input.InternalTransfer;
        entry.MillDowngrade = input.MillDowngrade;
        entry.EdgeFabric = input.EdgeFabric;
        entry.PendingRedye = input.PendingRedye;
        entry.RedyeReason = input.RedyeReason;
        entry.GradeReason = input.GradeReason;
        entry.OperatorName = operatorName;

        // 事务保证：更新记录 + 累计回写原子性
        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            _entryRepository.Update(entry);
            _dbContext.SaveChanges();

            // 重算累计数据
            UpdateColorCumulative(input.ColorId);
            if (originalColorId != input.ColorId)
                UpdateColorCumulative(originalColorId);

            transaction.Commit();
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public void Delete(long id)
    {
        var entry = GetEntryOrThrow(id);
        var colorId = entry.ColorId;

        // 事务保证：删除记录 + 累计回写原子性
        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            _entryRepository.Delete(entry);
            _dbContext.SaveChanges();

            // 重算累计数据
            UpdateColorCumulative(colorId);

            transaction.Commit();
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public PageOutput<WarehouseEntryOutput> GetList(WarehouseEntryQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);

        var query = _entryRepository.AsQueryable(false);

        if (input.StartDate.HasValue)
        {
            var start = new DateTimeOffset(input.StartDate.Value, TimeSpan.Zero);
            query = query.Where(e => e.EntryDate >= start);
        }

        if (input.EndDate.HasValue)
        {
            var end = new DateTimeOffset(input.EndDate.Value.AddDays(1), TimeSpan.Zero);
            query = query.Where(e => e.EntryDate < end);
        }

        if (input.ContractId.HasValue)
            query = query.Where(e => e.ContractId == input.ContractId.Value);

        var total = query.Count();
        var entries = query
            .OrderByDescending(e => e.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        var items = entries.Select(MapToOutput).ToList();

        return PageOutput<WarehouseEntryOutput>.Create(pageNumber, pageSize, total, items);
    }

    public WarehouseEntryOutput GetById(long id)
    {
        var entry = GetEntryOrThrow(id);
        return MapToOutput(entry);
    }

    public List<DailyReportOutput> GetDailyReport(DateTime? startDate, DateTime? endDate)
    {
        var query = _entryRepository.AsQueryable(false);

        if (startDate.HasValue)
        {
            var start = new DateTimeOffset(startDate.Value, TimeSpan.Zero);
            query = query.Where(e => e.EntryDate >= start);
        }

        if (endDate.HasValue)
        {
            var end = new DateTimeOffset(endDate.Value.AddDays(1), TimeSpan.Zero);
            query = query.Where(e => e.EntryDate < end);
        }

        var entries = query.OrderBy(e => e.EntryDate).ToList();

        return entries
            .GroupBy(e => e.EntryDate.Date)
            .Select(g => new DailyReportOutput
            {
                Date = g.Key,
                Entries = g.Select(MapToOutput).ToList(),
                TotalFirstGrade = g.Sum(e => e.RollFirstGrade),
                TotalGraded = g.Sum(e =>
                    e.RollFirstGrade +
                    (e.GradedProduct ?? 0) +
                    (e.SeparateFabric ?? 0) +
                    (e.InternalTransfer ?? 0) +
                    (e.MillDowngrade ?? 0) +
                    (e.EdgeFabric ?? 0))
            })
            .ToList();
    }

    /// <summary>
    /// 回写 ContractColor 累计数据（含乐观并发控制 + 最多 3 次重试）
    /// </summary>
    private void UpdateColorCumulative(long colorId)
    {
        const int maxRetries = 3;
        var retries = maxRetries;

        while (retries-- > 0)
        {
            try
            {
                // 重新获取颜色以确保拿到最新 RowVersion
                var color = _colorRepository.AsQueryable(false)
                    .FirstOrDefault(cc => cc.Id == colorId);
                if (color == null) return;

                // 聚合该颜色所有未删除入库记录
                var entries = _entryRepository.AsQueryable(false)
                    .Where(e => e.ColorId == colorId)
                    .ToList();

                color.CumulativeTotal = entries.Sum(e =>
                    e.RollFirstGrade +
                    (e.GradedProduct ?? 0) +
                    (e.SeparateFabric ?? 0) +
                    (e.InternalTransfer ?? 0) +
                    (e.MillDowngrade ?? 0) +
                    (e.EdgeFabric ?? 0));

                color.CumulativeFirstGrade = entries.Sum(e => e.RollFirstGrade);

                // 判断完结状态：DemandQty 为 string 类型，必须 TryParse
                if (decimal.TryParse(color.DemandQty, out var demand) && demand > 0)
                {
                    color.CompletionStatus = color.CumulativeTotal >= demand ? "已完结" : "未完结";
                }
                else
                {
                    color.CompletionStatus = "未完结";
                }

                _colorRepository.Update(color);
                _dbContext.SaveChanges();
                return;
            }
            catch (DbUpdateConcurrencyException)
            {
                if (retries == 0)
                    throw Oops.Oh("数据并发冲突，请重试操作");

                // 重新从数据库获取最新数据重试（含空值保护）
                var staleColor = _colorRepository.AsQueryable(false)
                    .FirstOrDefault(cc => cc.Id == colorId);
                if (staleColor != null)
                    _dbContext.Entry(staleColor).State = EntityState.Detached;
            }
        }
    }

    private WarehouseEntryEntity GetEntryOrThrow(long id)
    {
        var entry = _entryRepository.AsQueryable(false)
            .FirstOrDefault(e => e.Id == id);
        if (entry == null)
            throw Oops.Oh("入库记录不存在");
        return entry;
    }

    private static WarehouseEntryOutput MapToOutput(WarehouseEntryEntity e) => new()
    {
        Id = e.Id,
        ContractId = e.ContractId,
        OrderNo = e.OrderNo,
        ColorId = e.ColorId,
        ColorName = e.ColorName,
        RollFirstGrade = e.RollFirstGrade,
        RollCount = e.RollCount,
        GradedProduct = e.GradedProduct,
        SeparateFabric = e.SeparateFabric,
        Rework = e.Rework,
        InternalTransfer = e.InternalTransfer,
        MillDowngrade = e.MillDowngrade,
        EdgeFabric = e.EdgeFabric,
        PendingRedye = e.PendingRedye,
        RedyeReason = e.RedyeReason,
        GradeReason = e.GradeReason,
        OperatorName = e.OperatorName,
        EntryDate = e.EntryDate.DateTime,
        CreatedTime = e.CreatedTime.DateTime
    };
}
