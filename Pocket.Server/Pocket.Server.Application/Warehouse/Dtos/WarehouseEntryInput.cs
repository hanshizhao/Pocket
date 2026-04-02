namespace Pocket.Server.Application.Warehouse.Dtos;

/// <summary>
/// 质检入库录入输入
/// </summary>
public class WarehouseEntryInput
{
    public long ContractId { get; set; }

    public long ColorId { get; set; }

    public decimal RollFirstGrade { get; set; }

    public decimal RollCount { get; set; }

    public decimal? GradedProduct { get; set; }

    public decimal? SeparateFabric { get; set; }

    public string? Rework { get; set; }

    public decimal? InternalTransfer { get; set; }

    public decimal? MillDowngrade { get; set; }

    public decimal? EdgeFabric { get; set; }

    public decimal? PendingRedye { get; set; }

    public string? RedyeReason { get; set; }

    public string? GradeReason { get; set; }

    /// <summary>
    /// 入库日期（可选，不填则使用服务器当前时间）
    /// </summary>
    public DateTimeOffset? EntryDate { get; set; }
}
