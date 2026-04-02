namespace Pocket.Server.Application.Consumption.Dtos;

/// <summary>
/// 成本明细输出
/// </summary>
public class CostDetailOutput
{
    public long ColorId { get; set; }

    public decimal TotalCost { get; set; }

    public List<CostItem> Items { get; set; } = [];
}

/// <summary>
/// 成本明细项
/// </summary>
public class CostItem
{
    public string MaterialName { get; set; }

    public decimal ConsumedQty { get; set; }

    public decimal UnitPrice { get; set; }

    public decimal Subtotal { get; set; }
}
