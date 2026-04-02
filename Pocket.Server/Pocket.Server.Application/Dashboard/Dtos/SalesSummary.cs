namespace Pocket.Server.Application.Dashboard.Dtos;

/// <summary>
/// 销售汇总
/// </summary>
public class SalesSummary
{
    public int TotalContracts { get; set; }

    public decimal TotalOrderAmount { get; set; }

    public List<MonthlyTrend> MonthlyTrends { get; set; } = [];

    public List<CustomerDistribution> CustomerDistributions { get; set; } = [];
}

/// <summary>
/// 月度趋势
/// </summary>
public class MonthlyTrend
{
    public string Month { get; set; }

    public int Count { get; set; }

    public decimal Amount { get; set; }
}

/// <summary>
/// 客户分布
/// </summary>
public class CustomerDistribution
{
    public string Customer { get; set; }

    public decimal Amount { get; set; }
}
