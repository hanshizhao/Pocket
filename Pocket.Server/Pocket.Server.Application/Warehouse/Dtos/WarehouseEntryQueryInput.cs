namespace Pocket.Server.Application.Warehouse.Dtos;

/// <summary>
/// 质检入库查询输入
/// </summary>
public class WarehouseEntryQueryInput
{
    public int PageNumber { get; set; } = 1;

    public int PageSize { get; set; } = 20;

    public DateTime? StartDate { get; set; }

    public DateTime? EndDate { get; set; }

    public long? ContractId { get; set; }
}
