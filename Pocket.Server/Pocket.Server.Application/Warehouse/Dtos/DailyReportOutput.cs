namespace Pocket.Server.Application.Warehouse.Dtos;

/// <summary>
/// 每日入库汇总报告
/// </summary>
public class DailyReportOutput
{
    public DateTime Date { get; set; }

    public List<WarehouseEntryOutput> Entries { get; set; } = [];

    public decimal TotalFirstGrade { get; set; }

    public decimal TotalGraded { get; set; }
}
