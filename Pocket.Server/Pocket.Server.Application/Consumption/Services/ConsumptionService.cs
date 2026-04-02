using Microsoft.EntityFrameworkCore;
using Pocket.Server.Application.Consumption.Dtos;
using Pocket.Server.Core.Models;
using Pocket.Server.EntityFramework.Core;
using MaterialConsumptionEntity = Pocket.Server.EntityFramework.Core.Entities.MaterialConsumption;
using ContractEntity = Pocket.Server.EntityFramework.Core.Entities.Contract;
using ContractColorEntity = Pocket.Server.EntityFramework.Core.Entities.ContractColor;
using MaterialEntity = Pocket.Server.EntityFramework.Core.Entities.Material;

namespace Pocket.Server.Application.Consumption.Services;

/// <summary>
/// 物料消耗服务实现 — 批量录入消耗 + ContractColor.Cost 自动核算
/// </summary>
public class ConsumptionService : IConsumptionService, IScoped
{
    private readonly IRepository<MaterialConsumptionEntity> _consumptionRepository;
    private readonly IRepository<ContractEntity> _contractRepository;
    private readonly IRepository<ContractColorEntity> _colorRepository;
    private readonly IRepository<MaterialEntity> _materialRepository;
    private readonly DefaultDbContext _dbContext;

    public ConsumptionService(
        IRepository<MaterialConsumptionEntity> consumptionRepository,
        IRepository<ContractEntity> contractRepository,
        IRepository<ContractColorEntity> colorRepository,
        IRepository<MaterialEntity> materialRepository,
        DefaultDbContext dbContext)
    {
        _consumptionRepository = consumptionRepository;
        _contractRepository = contractRepository;
        _colorRepository = colorRepository;
        _materialRepository = materialRepository;
        _dbContext = dbContext;
    }

    public void Create(ConsumptionInput input, string operatorName)
    {
        // 校验颜色存在且合同已审核
        var color = _colorRepository.AsQueryable(false)
            .FirstOrDefault(cc => cc.Id == input.ColorId);
        if (color == null)
            throw Oops.Oh("颜色不存在");

        ValidateContractStatus(color.ContractId);

        if (input.Items == null || input.Items.Count == 0)
            throw Oops.Oh("消耗项不能为空");

        // 预加载物料主数据（用于缺失 MaterialPrice 时回填）
        var materialIds = input.Items.Select(i => i.MaterialId).Distinct().ToList();
        var materials = _materialRepository.AsQueryable(false)
            .Where(m => materialIds.Contains(m.Id))
            .ToDictionary(m => m.Id);

        // 批量创建消耗记录
        var records = new List<MaterialConsumptionEntity>();
        foreach (var item in input.Items)
        {
            if (!materials.TryGetValue(item.MaterialId, out var material))
                throw Oops.Oh($"物料 {item.MaterialId} 不存在");
            if (item.ConsumedQty <= 0)
                throw Oops.Oh("消耗数量必须大于0");

            var price = item.MaterialPrice ?? material.UnitPrice;
            if (price < 0)
                throw Oops.Oh("物料单价不能为负数");

            records.Add(new MaterialConsumptionEntity
            {
                ColorId = input.ColorId,
                MaterialId = item.MaterialId,
                MaterialPrice = price,
                ConsumedQty = item.ConsumedQty,
                OperatorName = operatorName
            });
        }

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            foreach (var record in records)
                _consumptionRepository.Insert(record);

            _dbContext.SaveChanges();
            RecalculateCost(input.ColorId);

            transaction.Commit();
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public void Update(long id, ConsumptionUpdateInput input, string operatorName)
    {
        var record = GetRecordOrThrow(id);

        // 校验合同状态
        var color = _colorRepository.AsQueryable(false)
            .FirstOrDefault(cc => cc.Id == record.ColorId);
        if (color == null)
            throw Oops.Oh("颜色不存在");
        ValidateContractStatus(color.ContractId);

        var material = _materialRepository.AsQueryable(false)
            .FirstOrDefault(m => m.Id == input.MaterialId);
        if (material == null)
            throw Oops.Oh($"物料 {input.MaterialId} 不存在");

        if (input.ConsumedQty <= 0)
            throw Oops.Oh("消耗数量必须大于0");

        var price = input.MaterialPrice ?? material.UnitPrice;
        if (price < 0)
            throw Oops.Oh("物料单价不能为负数");

        record.MaterialId = input.MaterialId;
        record.MaterialPrice = price;
        record.ConsumedQty = input.ConsumedQty;
        record.OperatorName = operatorName;

        var colorId = record.ColorId;

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            _consumptionRepository.Update(record);
            _dbContext.SaveChanges();

            RecalculateCost(colorId);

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
        var record = GetRecordOrThrow(id);
        var colorId = record.ColorId;

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            record.IsDeleted = true;
            _consumptionRepository.Update(record);
            _dbContext.SaveChanges();

            RecalculateCost(colorId);

            transaction.Commit();
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public PageOutput<ConsumptionOutput> GetList(long? colorId, int pageNumber, int pageSize)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _consumptionRepository.AsQueryable(false);

        if (colorId.HasValue)
            query = query.Where(c => c.ColorId == colorId.Value);

        var total = query.Count();
        var records = query
            .OrderByDescending(c => c.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        // 批量获取物料名称
        var materialIds = records.Select(r => r.MaterialId).Distinct().ToList();
        var materials = _materialRepository.AsQueryable(false)
            .Where(m => materialIds.Contains(m.Id))
            .ToDictionary(m => m.Id);

        var items = records.Select(r => MapToOutput(r, materials)).ToList();

        return PageOutput<ConsumptionOutput>.Create(pageNumber, pageSize, total, items);
    }

    public CostDetailOutput GetCostDetail(long colorId)
    {
        var color = _colorRepository.AsQueryable(false)
            .FirstOrDefault(cc => cc.Id == colorId);
        if (color == null)
            throw Oops.Oh("颜色不存在");

        var records = _consumptionRepository.AsQueryable(false)
            .Where(c => c.ColorId == colorId)
            .ToList();

        if (records.Count == 0)
        {
            var otherCost = color.OtherCost ?? 0;
            return new CostDetailOutput { ColorId = colorId, TotalCost = otherCost, Items = new List<CostItem>() };
        }

        var materialIds = records.Select(r => r.MaterialId).Distinct().ToList();
        var materials = _materialRepository.AsQueryable(false)
            .Where(m => materialIds.Contains(m.Id))
            .ToDictionary(m => m.Id);

        var items = records
            .GroupBy(r => r.MaterialId)
            .Select(g =>
            {
                var name = materials.TryGetValue(g.Key, out var m) ? m.Name : "未知物料";
                var totalQty = g.Sum(r => r.ConsumedQty);
                var avgPrice = g.Average(r => r.MaterialPrice);
                return new CostItem
                {
                    MaterialName = name,
                    ConsumedQty = totalQty,
                    UnitPrice = avgPrice,
                    Subtotal = g.Sum(r => r.ConsumedQty * r.MaterialPrice)
                };
            })
            .ToList();

        var materialCost = items.Sum(i => i.Subtotal);
        return new CostDetailOutput
        {
            ColorId = colorId,
            TotalCost = materialCost + (color.OtherCost ?? 0),
            Items = items
        };
    }

    public void RecalculateCost(long colorId)
    {
        const int maxRetries = 3;
        var retries = maxRetries;

        while (retries-- > 0)
        {
            try
            {
                var color = _colorRepository.AsQueryable(false)
                    .FirstOrDefault(cc => cc.Id == colorId);
                if (color == null) return;

                var records = _consumptionRepository.AsQueryable(false)
                    .Where(c => c.ColorId == colorId)
                    .ToList();

                var materialCost = records.Sum(r => r.ConsumedQty * r.MaterialPrice);
                color.Cost = materialCost + (color.OtherCost ?? 0);

                _colorRepository.Update(color);
                _dbContext.SaveChanges();
                return;
            }
            catch (DbUpdateConcurrencyException)
            {
                if (retries == 0)
                    throw Oops.Oh("数据并发冲突，请重试操作");

                var staleColor = _colorRepository.AsQueryable(false)
                    .FirstOrDefault(cc => cc.Id == colorId);
                if (staleColor != null)
                    _dbContext.Entry(staleColor).State = EntityState.Detached;
            }
        }
    }

    private MaterialConsumptionEntity GetRecordOrThrow(long id)
    {
        var record = _consumptionRepository.AsQueryable(false)
            .FirstOrDefault(c => c.Id == id);
        if (record == null)
            throw Oops.Oh("消耗记录不存在");
        return record;
    }

    private void ValidateContractStatus(long contractId)
    {
        var contract = _contractRepository.AsQueryable(false)
            .FirstOrDefault(c => c.Id == contractId && !c.IsDeleted);
        if (contract == null)
            throw Oops.Oh("合同不存在");
        if (contract.Status != 3)
            throw Oops.Oh("只有生产已审核（状态3）的合同才能录入消耗");
    }

    private static ConsumptionOutput MapToOutput(MaterialConsumptionEntity r, Dictionary<long, MaterialEntity> materials)
    {
        var materialName = materials.TryGetValue(r.MaterialId, out var m) ? m.Name : "未知物料";
        return new ConsumptionOutput
        {
            Id = r.Id,
            ColorId = r.ColorId,
            MaterialId = r.MaterialId,
            MaterialName = materialName,
            MaterialPrice = r.MaterialPrice,
            ConsumedQty = r.ConsumedQty,
            OperatorName = r.OperatorName ?? "",
            CreatedTime = r.CreatedTime.DateTime
        };
    }
}
