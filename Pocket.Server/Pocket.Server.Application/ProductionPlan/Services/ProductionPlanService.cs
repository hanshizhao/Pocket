using Microsoft.EntityFrameworkCore;
using Pocket.Server.Application.ProductionPlan.Dtos;
using Pocket.Server.Core.Models;
using Pocket.Server.EntityFramework.Core;
using Microsoft.EntityFrameworkCore;
using ProductionPlanEntity = Pocket.Server.EntityFramework.Core.Entities.ProductionPlan;
using ContractColorEntity = Pocket.Server.EntityFramework.Core.Entities.ContractColor;
using ContractEntity = Pocket.Server.EntityFramework.Core.Entities.Contract;

namespace Pocket.Server.Application.ProductionPlan.Services;

/// <summary>
/// 生产计划服务实现 — 未排产颜色查询/批量创建/按日查询/取消
/// </summary>
public class ProductionPlanService : IProductionPlanService, IScoped
{
    private const string SchedulingStatusScheduled = "已排产";

    private readonly IRepository<ProductionPlanEntity> _planRepository;
    private readonly IRepository<ContractColorEntity> _colorRepository;
    private readonly IRepository<ContractEntity> _contractRepository;
    private readonly DefaultDbContext _dbContext;

    public ProductionPlanService(
        IRepository<ProductionPlanEntity> planRepository,
        IRepository<ContractColorEntity> colorRepository,
        IRepository<ContractEntity> contractRepository,
        DefaultDbContext dbContext)
    {
        _planRepository = planRepository;
        _colorRepository = colorRepository;
        _contractRepository = contractRepository;
        _dbContext = dbContext;
    }

    public List<UnscheduledColorOutput> GetUnscheduledColors()
    {
        // 查询所有已审核合同（Status==3）的色位，排除已排产的
        var colors = _colorRepository.AsQueryable(false)
            .Include(c => c.Contract)
            .Where(c => c.Contract != null && c.Contract.Status == 3 && !c.Contract.IsDeleted)
            .Where(c => c.SchedulingStatus != SchedulingStatusScheduled)
            .ToList();

        return colors.Select(c => new UnscheduledColorOutput
        {
            ContractId = c.ContractId,
            ColorId = c.Id,
            CustomerName = c.Contract?.CustomerName ?? "",
            OrderNo = c.Contract?.OrderNo ?? "",
            Spec = c.Contract?.Spec ?? "",
            ColorName = c.Name,
            DemandQty = c.DemandQty
        }).ToList();
    }

    public void Create(ProductionPlanInput input)
    {
        if (input.Items == null || input.Items.Count == 0)
            throw Oops.Oh("请至少选择一条色位");

        // 验证输入
        foreach (var item in input.Items)
        {
            if (item.ColorId <= 0)
                throw Oops.Oh("色位 ID 无效");
            if (item.InputQty <= 0)
                throw Oops.Oh("投坯数量必须大于 0");
        }

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            // C2 修复：批量预加载所有色位，避免 N+1 查询
            var colorIds = input.Items.Select(i => i.ColorId).ToList();
            var colorDict = _colorRepository.AsQueryable(false)
                .Where(c => colorIds.Contains(c.Id))
                .ToDictionary(c => c.Id);

            // 预加载合同，避免重复跟踪
            var contractIds = colorDict.Values.Select(c => c.ContractId).Distinct().ToList();
            var contractDict = _contractRepository.AsQueryable(false)
                .Where(c => contractIds.Contains(c.Id))
                .ToDictionary(c => c.Id);

            foreach (var item in input.Items)
            {
                if (!colorDict.TryGetValue(item.ColorId, out var color))
                    throw Oops.Oh($"色位 {item.ColorId} 不存在");

                var contract = contractDict.GetValueOrDefault(color.ContractId);
                if (contract == null || contract.Status != 3)
                    throw Oops.Oh($"色位 {item.ColorId} 对应的合同未通过生产审核");

                if (color.SchedulingStatus == SchedulingStatusScheduled)
                    throw Oops.Oh($"色位 {color.Name} 已排产，不能重复排产");

                var plan = new ProductionPlanEntity
                {
                    PlanDate = input.PlanDate,
                    ContractId = color.ContractId,
                    ColorId = color.Id,
                    CustomerName = contract.CustomerName ?? "",
                    OrderNo = contract.OrderNo ?? "",
                    Spec = contract.Spec ?? "",
                    ColorName = color.Name,
                    DemandQty = decimal.TryParse(color.DemandQty, out var demandQty) ? demandQty : null,
                    InputQty = item.InputQty,
                    Remark = item.Remark
                };
                _planRepository.Insert(plan);

                // 更新排产状态（直接 SQL 更新避免跟踪问题）
                _dbContext.Database.ExecuteSqlRaw(
                    "UPDATE ContractColor SET SchedulingStatus = {0} WHERE Id = {1}",
                    SchedulingStatusScheduled, color.Id);
            }

            _dbContext.SaveChanges();
            transaction.Commit();
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public PageOutput<ProductionPlanOutput> GetList(ProductionPlanQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);

        // I2 修复：移除多余的 AsQueryable() 调用
        var query = _planRepository.AsQueryable(false);

        if (input.PlanDate.HasValue)
        {
            var date = input.PlanDate.Value.Date;
            var nextDay = date.AddDays(1);
            query = query.Where(p => p.PlanDate >= date && p.PlanDate < nextDay);
        }

        var total = query.Count();
        var plans = query
            .OrderByDescending(p => p.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        var items = plans.Select(MapToOutput).ToList();

        return PageOutput<ProductionPlanOutput>.Create(pageNumber, pageSize, total, items);
    }

    public void Delete(long id)
    {
        var plan = _planRepository.AsQueryable(false).FirstOrDefault(p => p.Id == id);
        if (plan == null)
            throw Oops.Oh("生产计划不存在");

        // 恢复色位排产状态
        var color = _colorRepository.AsQueryable(false).FirstOrDefault(c => c.Id == plan.ColorId);
        if (color != null)
        {
            color.SchedulingStatus = null;
            _colorRepository.Update(color);
        }

        // I5 修复：软删除，与 FormulaService 惯例一致
        plan.IsDeleted = true;
        _planRepository.Update(plan);
        _dbContext.SaveChanges();
    }

    #region Private Methods

    private static ProductionPlanOutput MapToOutput(ProductionPlanEntity p) => new()
    {
        Id = p.Id,
        PlanDate = p.PlanDate,
        ContractId = p.ContractId,
        ColorId = p.ColorId,
        CustomerName = p.CustomerName,
        OrderNo = p.OrderNo,
        Spec = p.Spec,
        ColorName = p.ColorName,
        DemandQty = p.DemandQty,
        InputQty = p.InputQty,
        Remark = p.Remark,
        CreatedTime = p.CreatedTime.DateTime
    };

    #endregion
}
