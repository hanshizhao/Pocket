namespace Pocket.Server.Application.Dashboard.Dtos;

/// <summary>
/// 消耗汇总
/// </summary>
public class ConsumptionSummary
{
    public List<TopMaterial> TopMaterials { get; set; } = [];

    public List<DailyConsumption> DailyTrends { get; set; } = [];
}

/// <summary>
/// TOP10 物料用量
/// </summary>
public class TopMaterial
{
    public string MaterialName { get; set; }

    public decimal TotalQty { get; set; }
}

/// <summary>
/// 每日消耗趋势
/// </summary>
public class DailyConsumption
{
    public string Date { get; set; }

    public decimal Qty { get; set; }
}
