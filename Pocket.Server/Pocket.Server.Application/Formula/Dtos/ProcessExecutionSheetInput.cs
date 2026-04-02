using System;

namespace Pocket.Server.Application.Formula.Dtos;

/// <summary>
/// 工艺执行单输入
/// </summary>
public class ProcessExecutionSheetInput
{
    public string VacuumTemp { get; set; }
    public string PHValue { get; set; }
    public decimal? MaterialQty { get; set; }
    public decimal? CombinedQty { get; set; }
    public decimal? LiquidQty { get; set; }
    public string PostTreat1 { get; set; }
    public string PostTreat2 { get; set; }
    public string PostTreat3 { get; set; }
    public string EmptyMethod { get; set; }
    public string Level { get; set; }
    public string WaterPressure { get; set; }
    public string OperatorName { get; set; }
    public DateTimeOffset? OperationDate { get; set; }
}
