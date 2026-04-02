using System;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 生产计划（排产）
/// </summary>
public class ProductionPlan : BaseEntity
{
    /// <summary>
    /// 计划日期
    /// </summary>
    public DateTimeOffset PlanDate { get; set; }

    /// <summary>
    /// 合同 ID
    /// </summary>
    public long ContractId { get; set; }

    /// <summary>
    /// 色位 ID
    /// </summary>
    public long ColorId { get; set; }

    /// <summary>
    /// 客户名称
    /// </summary>
    public string CustomerName { get; set; }

    /// <summary>
    /// 订单号
    /// </summary>
    public string OrderNo { get; set; }

    /// <summary>
    /// 规格
    /// </summary>
    public string Spec { get; set; }

    /// <summary>
    /// 色名
    /// </summary>
    public string ColorName { get; set; }

    /// <summary>
    /// 要货数量
    /// </summary>
    public decimal? DemandQty { get; set; }

    /// <summary>
    /// 投坯数量
    /// </summary>
    public decimal InputQty { get; set; }

    /// <summary>
    /// 备注
    /// </summary>
    public string Remark { get; set; }

    /// <summary>
    /// 软删除标记
    /// </summary>
    public bool IsDeleted { get; set; }

    // Navigation properties
    public Contract Contract { get; set; }
    public ContractColor Color { get; set; }
}
