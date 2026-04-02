namespace Pocket.Server.Application.Warehouse.Dtos;

/// <summary>
/// 质检入库记录输出
/// </summary>
public class WarehouseEntryOutput
{
    public long Id { get; set; }

    public long ContractId { get; set; }

    public string OrderNo { get; set; }

    public long ColorId { get; set; }

    public string ColorName { get; set; }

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

    public string OperatorName { get; set; }

    public DateTime EntryDate { get; set; }

    public DateTime CreatedTime { get; set; }
}
