namespace Pocket.Server.Application.Dashboard.Dtos;

/// <summary>
/// 销售明细分页行
/// </summary>
public class SalesDetailRow
{
    public long ContractId { get; set; }
    public string OrderNo { get; set; }
    public string CustomerName { get; set; }
    public string OrderType { get; set; }
    public string Saler { get; set; }
    public string DeliveryDate { get; set; }
    public int Status { get; set; }
    public int ColorCount { get; set; }
    public decimal TotalAmount { get; set; }
    public string CreatedTime { get; set; }
}

/// <summary>
/// 生产明细分页行
/// </summary>
public class ProductionDetailRow
{
    public long ColorId { get; set; }
    public string ColorName { get; set; }
    public long ContractId { get; set; }
    public string OrderNo { get; set; }
    public string CustomerName { get; set; }
    public string DemandQty { get; set; }
    public decimal CumulativeTotal { get; set; }
    public decimal CumulativeFirstGrade { get; set; }
    public string CompletionStatus { get; set; }
    public string SchedulingStatus { get; set; }
}

/// <summary>
/// 消耗明细分页行
/// </summary>
public class ConsumptionDetailRow
{
    public long Id { get; set; }
    public long ColorId { get; set; }
    public string ColorName { get; set; }
    public long ContractId { get; set; }
    public string OrderNo { get; set; }
    public long MaterialId { get; set; }
    public string MaterialName { get; set; }
    public decimal ConsumedQty { get; set; }
    public decimal MaterialPrice { get; set; }
    public decimal Subtotal { get; set; }
    public string OperatorName { get; set; }
    public string CreatedTime { get; set; }
}
