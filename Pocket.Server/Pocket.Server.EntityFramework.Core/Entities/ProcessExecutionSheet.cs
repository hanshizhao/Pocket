using System;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 工艺执行单
/// </summary>
public class ProcessExecutionSheet : BaseEntity
{
    /// <summary>
    /// 处方 ID（唯一，一个处方对应一张工艺执行单）
    /// </summary>
    public long FormulaId { get; set; }

    /// <summary>
    /// 真空温度
    /// </summary>
    public string VacuumTemp { get; set; }

    /// <summary>
    /// pH 值
    /// </summary>
    public string PHValue { get; set; }

    /// <summary>
    /// 投料量
    /// </summary>
    public decimal? MaterialQty { get; set; }

    /// <summary>
    /// 拼混量
    /// </summary>
    public decimal? CombinedQty { get; set; }

    /// <summary>
    /// 液量
    /// </summary>
    public decimal? LiquidQty { get; set; }

    /// <summary>
    /// 后处理1
    /// </summary>
    public string PostTreat1 { get; set; }

    /// <summary>
    /// 后处理2
    /// </summary>
    public string PostTreat2 { get; set; }

    /// <summary>
    /// 后处理3
    /// </summary>
    public string PostTreat3 { get; set; }

    /// <summary>
    /// 空洗方法
    /// </summary>
    public string EmptyMethod { get; set; }

    /// <summary>
    /// 档位
    /// </summary>
    public string Level { get; set; }

    /// <summary>
    /// 水压
    /// </summary>
    public string WaterPressure { get; set; }

    /// <summary>
    /// 操作员姓名
    /// </summary>
    public string OperatorName { get; set; }

    /// <summary>
    /// 操作日期
    /// </summary>
    public DateTimeOffset? OperationDate { get; set; }

    /// <summary>
    /// 关联处方
    /// </summary>
    public Formula Formula { get; set; }
}
