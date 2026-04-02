namespace Pocket.Server.Application.Consumption.Dtos;

/// <summary>
/// 物料消耗单条更新输入（PUT）
/// </summary>
public class ConsumptionUpdateInput
{
    public long MaterialId { get; set; }

    public decimal ConsumedQty { get; set; }

    /// <summary>
    /// 物料单价（可选，不填则从物料主数据获取 UnitPrice）
    /// </summary>
    public decimal? MaterialPrice { get; set; }
}
