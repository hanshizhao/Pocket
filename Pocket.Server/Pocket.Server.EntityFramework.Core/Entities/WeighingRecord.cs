using System;
using System.Collections.Generic;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 称料记录
/// </summary>
public class WeighingRecord : BaseEntity
{
    /// <summary>
    /// 称料单号
    /// </summary>
    public string DocumentNo { get; set; }

    /// <summary>
    /// 处方 ID
    /// </summary>
    public long FormulaId { get; set; }

    /// <summary>
    /// 色位 ID
    /// </summary>
    public long ColorId { get; set; }

    /// <summary>
    /// 显示数量
    /// </summary>
    public decimal? DisplayQty { get; set; }

    /// <summary>
    /// 实际数量
    /// </summary>
    public decimal ActualQty { get; set; }

    /// <summary>
    /// 操作人 ID
    /// </summary>
    public long? OperatorId { get; set; }

    /// <summary>
    /// 操作人姓名
    /// </summary>
    public string OperatorName { get; set; }

    /// <summary>
    /// 状态：0=已发送, 1=已接收, 2=已完成, -1=终止, -9=撤回
    /// </summary>
    public int Status { get; set; }

    /// <summary>
    /// 提交时间
    /// </summary>
    public DateTimeOffset? SubmitTime { get; set; }

    /// <summary>
    /// 完成时间
    /// </summary>
    public DateTimeOffset? CompleteTime { get; set; }

    // Navigation properties
    public Formula Formula { get; set; }
    public ContractColor Color { get; set; }
    public List<WeighingDetail> Details { get; set; }
}
