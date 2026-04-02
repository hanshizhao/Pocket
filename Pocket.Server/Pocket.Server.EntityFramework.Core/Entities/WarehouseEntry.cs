using System;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 质检入库记录
/// </summary>
public class WarehouseEntry : BaseEntity
{
    public long ContractId { get; set; }

    public string OrderNo { get; set; }

    public long ColorId { get; set; }

    public string ColorName { get; set; }

    /// <summary>
    /// 一等品量（卷）
    /// </summary>
    public decimal RollFirstGrade { get; set; }

    /// <summary>
    /// 总卷数
    /// </summary>
    public decimal RollCount { get; set; }

    /// <summary>
    /// 定等品
    /// </summary>
    public decimal? GradedProduct { get; set; }

    /// <summary>
    /// 分离布
    /// </summary>
    public decimal? SeparateFabric { get; set; }

    /// <summary>
    /// 返工
    /// </summary>
    public string Rework { get; set; }

    /// <summary>
    /// 内部转移
    /// </summary>
    public decimal? InternalTransfer { get; set; }

    /// <summary>
    /// 厂家降级
    /// </summary>
    public decimal? MillDowngrade { get; set; }

    /// <summary>
    /// 边布
    /// </summary>
    public decimal? EdgeFabric { get; set; }

    /// <summary>
    /// 待回染
    /// </summary>
    public decimal? PendingRedye { get; set; }

    /// <summary>
    /// 回染原因
    /// </summary>
    public string RedyeReason { get; set; }

    /// <summary>
    /// 定等原因
    /// </summary>
    public string GradeReason { get; set; }

    /// <summary>
    /// 操作员姓名（服务层通过 IHttpContextAccessor 获取当前用户名赋值）
    /// </summary>
    public string OperatorName { get; set; }

    /// <summary>
    /// 入库日期
    /// </summary>
    public DateTimeOffset EntryDate { get; set; }

    /// <summary>
    /// 导航属性：合同
    /// </summary>
    public Contract Contract { get; set; }

    /// <summary>
    /// 导航属性：颜色（ContractColor）
    /// </summary>
    public ContractColor Color { get; set; }
}
