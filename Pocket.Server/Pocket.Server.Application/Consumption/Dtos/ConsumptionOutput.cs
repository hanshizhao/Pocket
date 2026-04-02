namespace Pocket.Server.Application.Consumption.Dtos;

/// <summary>
/// 物料消耗记录输出
/// </summary>
public class ConsumptionOutput
{
    public long Id { get; set; }

    public long ColorId { get; set; }

    public long MaterialId { get; set; }

    public string MaterialName { get; set; }

    public decimal MaterialPrice { get; set; }

    public decimal ConsumedQty { get; set; }

    public string OperatorName { get; set; }

    public DateTime CreatedTime { get; set; }
}
