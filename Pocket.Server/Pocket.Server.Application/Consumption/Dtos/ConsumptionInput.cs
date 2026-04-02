namespace Pocket.Server.Application.Consumption.Dtos;

/// <summary>
/// 物料消耗批量录入输入
/// </summary>
public class ConsumptionInput
{
    public long ColorId { get; set; }

    public List<ConsumptionItemInput> Items { get; set; } = [];
}

/// <summary>
/// 单条物料消耗项
/// </summary>
public class ConsumptionItemInput
{
    public long MaterialId { get; set; }

    public decimal ConsumedQty { get; set; }

    /// <summary>
    /// 物料单价（可选，不填则从物料主数据获取 UnitPrice）
    /// </summary>
    public decimal? MaterialPrice { get; set; }
}
