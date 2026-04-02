using System;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 助剂称量任务
/// </summary>
public class WeighingTask : BaseEntity
{
    /// <summary>
    /// 工单号
    /// </summary>
    public string WorkId { get; set; }

    /// <summary>
    /// 订单号
    /// </summary>
    public string OrderNo { get; set; }

    /// <summary>
    /// 色位 ID
    /// </summary>
    public long ColorId { get; set; }

    /// <summary>
    /// 色名
    /// </summary>
    public string ColorName { get; set; }

    /// <summary>
    /// 设备名称
    /// </summary>
    public string EquipmentName { get; set; }

    /// <summary>
    /// 计划数量
    /// </summary>
    public decimal? PlanQty { get; set; }

    /// <summary>
    /// 槽位数量（JSON 字符串）
    /// </summary>
    public string BinQuantities { get; set; }

    /// <summary>
    /// 状态
    /// </summary>
    public int Status { get; set; }

    /// <summary>
    /// 操作人 ID
    /// </summary>
    public long? OperatorId { get; set; }

    /// <summary>
    /// 操作人姓名
    /// </summary>
    public string OperatorName { get; set; }

    /// <summary>
    /// 打印次数
    /// </summary>
    public int PrintCount { get; set; }

    /// <summary>
    /// 提交时间
    /// </summary>
    public DateTimeOffset? SubmitTime { get; set; }

    // Navigation properties
    public ContractColor Color { get; set; }
}
