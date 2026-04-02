using System;
using System.Collections.Generic;

namespace Pocket.Server.Application.ProductionPlan.Dtos;

/// <summary>
/// 生产计划批量创建输入
/// </summary>
public class ProductionPlanInput
{
    /// <summary>
    /// 计划日期
    /// </summary>
    public DateTimeOffset PlanDate { get; set; }

    /// <summary>
    /// 计划明细列表
    /// </summary>
    public List<ProductionPlanItemInput> Items { get; set; } = [];
}

/// <summary>
/// 单条计划明细输入
/// </summary>
public class ProductionPlanItemInput
{
    public long ColorId { get; set; }
    public decimal InputQty { get; set; }
    public string Remark { get; set; }
}

/// <summary>
/// 生产计划输出
/// </summary>
public class ProductionPlanOutput
{
    public long Id { get; set; }
    public DateTimeOffset PlanDate { get; set; }
    public long ContractId { get; set; }
    public long ColorId { get; set; }
    public string CustomerName { get; set; }
    public string OrderNo { get; set; }
    public string Spec { get; set; }
    public string ColorName { get; set; }
    public decimal? DemandQty { get; set; }
    public decimal InputQty { get; set; }
    public string Remark { get; set; }
    public DateTime CreatedTime { get; set; }
}

/// <summary>
/// 未排产颜色输出
/// </summary>
public class UnscheduledColorOutput
{
    public long ContractId { get; set; }
    public long ColorId { get; set; }
    public string CustomerName { get; set; }
    public string OrderNo { get; set; }
    public string Spec { get; set; }
    public string ColorName { get; set; }
    public string DemandQty { get; set; }
}

/// <summary>
/// 生产计划查询输入
/// </summary>
public class ProductionPlanQueryInput
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 20;

    /// <summary>
    /// 按日期筛选
    /// </summary>
    public DateTimeOffset? PlanDate { get; set; }
}
