namespace Pocket.Server.Application.Dashboard.Dtos;

/// <summary>
/// 生产汇总
/// </summary>
public class ProductionSummary
{
    public int ScheduledCount { get; set; }

    public int UnscheduledCount { get; set; }

    public List<DailyInputTrend> DailyInputTrends { get; set; } = [];

    public List<DailyFirstGradeRate> DailyFirstGradeRates { get; set; } = [];
}

/// <summary>
/// 每日投坯量趋势
/// </summary>
public class DailyInputTrend
{
    public string Date { get; set; }

    public decimal Qty { get; set; }
}

/// <summary>
/// 每日一等品率
/// </summary>
public class DailyFirstGradeRate
{
    public string Date { get; set; }

    public decimal Rate { get; set; }
}
