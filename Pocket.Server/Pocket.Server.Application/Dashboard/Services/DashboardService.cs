using Pocket.Server.Application.Consumption.Dtos;
using Pocket.Server.Application.Consumption.Services;
using Pocket.Server.Application.Dashboard.Dtos;
using Pocket.Server.Core.Models;
using ContractEntity = Pocket.Server.EntityFramework.Core.Entities.Contract;
using ContractColorEntity = Pocket.Server.EntityFramework.Core.Entities.ContractColor;
using WarehouseEntryEntity = Pocket.Server.EntityFramework.Core.Entities.WarehouseEntry;
using MaterialConsumptionEntity = Pocket.Server.EntityFramework.Core.Entities.MaterialConsumption;
using MaterialEntity = Pocket.Server.EntityFramework.Core.Entities.Material;
using ProductionPlanEntity = Pocket.Server.EntityFramework.Core.Entities.ProductionPlan;

namespace Pocket.Server.Application.Dashboard.Services;

/// <summary>
/// 数据报表看板服务实现 — 3 汇总 + 3 明细 + 成本构成
/// </summary>
public class DashboardService : IDashboardService, IScoped
{
    private readonly IRepository<ContractEntity> _contractRepository;
    private readonly IRepository<ContractColorEntity> _colorRepository;
    private readonly IRepository<WarehouseEntryEntity> _entryRepository;
    private readonly IRepository<MaterialConsumptionEntity> _consumptionRepository;
    private readonly IRepository<MaterialEntity> _materialRepository;
    private readonly IRepository<ProductionPlanEntity> _planRepository;
    private readonly IConsumptionService _consumptionService;

    public DashboardService(
        IRepository<ContractEntity> contractRepository,
        IRepository<ContractColorEntity> colorRepository,
        IRepository<WarehouseEntryEntity> entryRepository,
        IRepository<MaterialConsumptionEntity> consumptionRepository,
        IRepository<MaterialEntity> materialRepository,
        IRepository<ProductionPlanEntity> planRepository,
        IConsumptionService consumptionService)
    {
        _contractRepository = contractRepository;
        _colorRepository = colorRepository;
        _entryRepository = entryRepository;
        _consumptionRepository = consumptionRepository;
        _materialRepository = materialRepository;
        _planRepository = planRepository;
        _consumptionService = consumptionService;
    }

    public SalesSummary GetSalesSummary(DateTime? start, DateTime? end)
    {
        var contracts = GetApprovedContracts(start, end);

        var colorIds = contracts.SelectMany(c => c.Colors ?? new List<ContractColorEntity>()).Select(cc => cc.Id).ToHashSet();
        var allColors = _colorRepository.AsQueryable(false)
            .Where(cc => colorIds.Contains(cc.Id))
            .ToList();

        var totalAmount = allColors.Sum(cc => cc.OrderPrice ?? 0);

        var monthlyTrends = contracts
            .GroupBy(c => c.CreatedTime.ToString("yyyy-MM"))
            .Select(g => new MonthlyTrend
            {
                Month = g.Key,
                Count = g.Count(),
                Amount = g.SelectMany(c => c.Colors ?? new List<ContractColorEntity>()).Sum(cc => cc.OrderPrice ?? 0)
            })
            .OrderBy(m => m.Month)
            .ToList();

        var customerDistributions = contracts
            .GroupBy(c => c.CustomerName ?? "未知客户")
            .Select(g => new CustomerDistribution
            {
                Customer = g.Key,
                Amount = g.SelectMany(c => c.Colors ?? new List<ContractColorEntity>()).Sum(cc => cc.OrderPrice ?? 0)
            })
            .OrderByDescending(d => d.Amount)
            .ToList();

        return new SalesSummary
        {
            TotalContracts = contracts.Count,
            TotalOrderAmount = totalAmount,
            MonthlyTrends = monthlyTrends,
            CustomerDistributions = customerDistributions
        };
    }

    public ProductionSummary GetProductionSummary(DateTime? start, DateTime? end)
    {
        var allColors = _colorRepository.AsQueryable(false).ToList();

        var scheduledCount = allColors.Count(cc => cc.SchedulingStatus == "已排产");
        var unscheduledCount = allColors.Count - scheduledCount;

        // 投坯量趋势（从 ProductionPlan）
        var planQuery = _planRepository.AsQueryable(false)
            .Where(p => !p.IsDeleted);

        if (start.HasValue)
            planQuery = planQuery.Where(p => p.PlanDate >= start.Value);
        if (end.HasValue)
            planQuery = planQuery.Where(p => p.PlanDate <= end.Value);

        var plans = planQuery.ToList();

        var dailyInputTrends = plans
            .GroupBy(p => p.PlanDate.ToString("yyyy-MM-dd"))
            .Select(g => new DailyInputTrend
            {
                Date = g.Key,
                Qty = g.Sum(p => p.InputQty)
            })
            .OrderBy(d => d.Date)
            .ToList();

        // 一等品率趋势（从 WarehouseEntry 按日聚合）
        var entryQuery = _entryRepository.AsQueryable(false);

        if (start.HasValue)
            entryQuery = entryQuery.Where(e => e.EntryDate >= start.Value);
        if (end.HasValue)
            entryQuery = entryQuery.Where(e => e.EntryDate <= end.Value);

        var entries = entryQuery.ToList();

        var dailyFirstGradeRates = entries
            .GroupBy(e => e.EntryDate.ToString("yyyy-MM-dd"))
            .Select(g =>
            {
                var firstGrade = g.Sum(e => e.RollFirstGrade);
                var total = g.Sum(e =>
                    e.RollFirstGrade
                    + (e.GradedProduct ?? 0)
                    + (e.SeparateFabric ?? 0)
                    + (e.InternalTransfer ?? 0)
                    + (e.MillDowngrade ?? 0)
                    + (e.EdgeFabric ?? 0));
                return new DailyFirstGradeRate
                {
                    Date = g.Key,
                    Rate = total > 0 ? Math.Round(firstGrade / total * 100, 2) : 0
                };
            })
            .OrderBy(d => d.Date)
            .ToList();

        return new ProductionSummary
        {
            ScheduledCount = scheduledCount,
            UnscheduledCount = unscheduledCount,
            DailyInputTrends = dailyInputTrends,
            DailyFirstGradeRates = dailyFirstGradeRates
        };
    }

    public ConsumptionSummary GetConsumptionSummary(DateTime? start, DateTime? end, int? materialType)
    {
        var query = _consumptionRepository.AsQueryable(false)
            .Where(c => !c.IsDeleted);

        if (start.HasValue)
            query = query.Where(c => c.CreatedTime >= start.Value);
        if (end.HasValue)
            query = query.Where(c => c.CreatedTime <= end.Value);

        var consumptions = query.ToList();

        // 按物料类型过滤
        if (materialType.HasValue)
        {
            var materialIds = consumptions.Select(c => c.MaterialId).Distinct().ToList();
            var filteredMaterialIds = _materialRepository.AsQueryable(false)
                .Where(m => materialIds.Contains(m.Id) && m.Type == materialType.Value)
                .Select(m => m.Id)
                .ToHashSet();
            consumptions = consumptions.Where(c => filteredMaterialIds.Contains(c.MaterialId)).ToList();
        }

        // 获取物料名称
        var allMaterialIds = consumptions.Select(c => c.MaterialId).Distinct().ToList();
        var materials = _materialRepository.AsQueryable(false)
            .Where(m => allMaterialIds.Contains(m.Id))
            .ToDictionary(m => m.Id);

        // TOP10 物料用量
        var topMaterials = consumptions
            .GroupBy(c => c.MaterialId)
            .Select(g => new TopMaterial
            {
                MaterialName = materials.TryGetValue(g.Key, out var m) ? m.Name : "未知物料",
                TotalQty = g.Sum(c => c.ConsumedQty)
            })
            .OrderByDescending(t => t.TotalQty)
            .Take(10)
            .ToList();

        // 每日消耗趋势
        var dailyTrends = consumptions
            .GroupBy(c => c.CreatedTime.ToString("yyyy-MM-dd"))
            .Select(g => new DailyConsumption
            {
                Date = g.Key,
                Qty = g.Sum(c => c.ConsumedQty)
            })
            .OrderBy(d => d.Date)
            .ToList();

        return new ConsumptionSummary
        {
            TopMaterials = topMaterials,
            DailyTrends = dailyTrends
        };
    }

    public PageOutput<SalesDetailRow> GetSalesDetail(DateTime? start, DateTime? end, int pageNumber, int pageSize)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var contracts = GetApprovedContracts(start, end);

        var rows = contracts
            .Select(c =>
            {
                var colors = c.Colors ?? new List<ContractColorEntity>();
                return new SalesDetailRow
                {
                    ContractId = c.Id,
                    OrderNo = c.OrderNo ?? "",
                    CustomerName = c.CustomerName ?? "",
                    OrderType = c.OrderType ?? "",
                    Saler = c.Saler ?? "",
                    DeliveryDate = c.DeliveryDate?.ToString("yyyy-MM-dd") ?? "",
                    Status = c.Status,
                    ColorCount = colors.Count,
                    TotalAmount = colors.Sum(cc => cc.OrderPrice ?? 0),
                    CreatedTime = c.CreatedTime.ToString("yyyy-MM-dd HH:mm:ss")
                };
            })
            .OrderByDescending(r => r.ContractId)
            .ToList();

        var total = rows.Count;
        var items = rows
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return PageOutput<SalesDetailRow>.Create(pageNumber, pageSize, total, items);
    }

    public PageOutput<ProductionDetailRow> GetProductionDetail(DateTime? start, DateTime? end, int pageNumber, int pageSize)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var colors = _colorRepository.AsQueryable(false).ToList();

        // 加载合同信息
        var contractIds = colors.Select(cc => cc.ContractId).Distinct().ToList();
        var contracts = _contractRepository.AsQueryable(false)
            .Where(c => contractIds.Contains(c.Id) && !c.IsDeleted)
            .ToDictionary(c => c.Id);

        var rows = colors
            .Where(cc => contracts.ContainsKey(cc.ContractId))
            .Select(cc =>
            {
                var contract = contracts[cc.ContractId];
                return new ProductionDetailRow
                {
                    ColorId = cc.Id,
                    ColorName = cc.Name ?? "",
                    ContractId = cc.ContractId,
                    OrderNo = contract.OrderNo ?? "",
                    CustomerName = contract.CustomerName ?? "",
                    DemandQty = cc.DemandQty ?? "",
                    CumulativeTotal = cc.CumulativeTotal,
                    CumulativeFirstGrade = cc.CumulativeFirstGrade,
                    CompletionStatus = cc.CompletionStatus ?? "未完结",
                    SchedulingStatus = cc.SchedulingStatus ?? "未排产"
                };
            })
            .OrderByDescending(r => r.ColorId)
            .ToList();

        // 按日期过滤（通过合同的创建时间）
        if (start.HasValue || end.HasValue)
        {
            rows = rows.Where(r =>
            {
                if (!contracts.TryGetValue(r.ContractId, out var c)) return false;
                if (start.HasValue && c.CreatedTime < start.Value) return false;
                if (end.HasValue && c.CreatedTime > end.Value) return false;
                return true;
            }).ToList();
        }

        var total = rows.Count;
        var items = rows
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return PageOutput<ProductionDetailRow>.Create(pageNumber, pageSize, total, items);
    }

    public PageOutput<ConsumptionDetailRow> GetConsumptionDetail(DateTime? start, DateTime? end, int pageNumber, int pageSize)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _consumptionRepository.AsQueryable(false)
            .Where(c => !c.IsDeleted);

        if (start.HasValue)
            query = query.Where(c => c.CreatedTime >= start.Value);
        if (end.HasValue)
            query = query.Where(c => c.CreatedTime <= end.Value);

        var allRecords = query.ToList();

        // 批量获取关联数据
        var colorIds = allRecords.Select(r => r.ColorId).Distinct().ToList();
        var colors = _colorRepository.AsQueryable(false)
            .Where(cc => colorIds.Contains(cc.Id))
            .ToDictionary(cc => cc.Id);

        var contractIds = colors.Values.Select(cc => cc.ContractId).Distinct().ToList();
        var contracts = _contractRepository.AsQueryable(false)
            .Where(c => contractIds.Contains(c.Id))
            .ToDictionary(c => c.Id);

        var materialIds = allRecords.Select(r => r.MaterialId).Distinct().ToList();
        var materials = _materialRepository.AsQueryable(false)
            .Where(m => materialIds.Contains(m.Id))
            .ToDictionary(m => m.Id);

        var rows = allRecords
            .Select(r =>
            {
                var color = colors.TryGetValue(r.ColorId, out var cc) ? cc : null;
                var contract = color != null && contracts.TryGetValue(color.ContractId, out var c) ? c : null;
                var material = materials.TryGetValue(r.MaterialId, out var m) ? m : null;
                return new ConsumptionDetailRow
                {
                    Id = r.Id,
                    ColorId = r.ColorId,
                    ColorName = color?.Name ?? "",
                    ContractId = color?.ContractId ?? 0,
                    OrderNo = contract?.OrderNo ?? "",
                    MaterialId = r.MaterialId,
                    MaterialName = material?.Name ?? "未知物料",
                    ConsumedQty = r.ConsumedQty,
                    MaterialPrice = r.MaterialPrice,
                    Subtotal = r.ConsumedQty * r.MaterialPrice,
                    OperatorName = r.OperatorName ?? "",
                    CreatedTime = r.CreatedTime.ToString("yyyy-MM-dd HH:mm:ss")
                };
            })
            .OrderByDescending(r => r.Id)
            .ToList();

        var total = rows.Count;
        var items = rows
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return PageOutput<ConsumptionDetailRow>.Create(pageNumber, pageSize, total, items);
    }

    public CostDetailOutput GetCostBreakdown(long colorId)
    {
        return _consumptionService.GetCostDetail(colorId);
    }

    private List<ContractEntity> GetApprovedContracts(DateTime? start, DateTime? end)
    {
        var query = _contractRepository.AsQueryable(false)
            .Where(c => !c.IsDeleted && c.Status == 3);

        if (start.HasValue)
            query = query.Where(c => c.CreatedTime >= start.Value);
        if (end.HasValue)
            query = query.Where(c => c.CreatedTime <= end.Value);

        var contracts = query.ToList();

        // 批量加载颜色
        var contractIds = contracts.Select(c => c.Id).ToList();
        var colors = _colorRepository.AsQueryable(false)
            .Where(cc => contractIds.Contains(cc.ContractId))
            .ToList();

        var colorLookup = colors.ToLookup(cc => cc.ContractId);
        foreach (var contract in contracts)
        {
            contract.Colors = colorLookup[contract.Id].ToList();
        }

        return contracts;
    }
}
