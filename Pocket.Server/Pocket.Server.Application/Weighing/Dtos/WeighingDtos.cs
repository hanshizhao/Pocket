using System;
using System.Collections.Generic;

namespace Pocket.Server.Application.Weighing.Dtos;

/// <summary>
/// 称料记录输出
/// </summary>
public class WeighingRecordOutput
{
    public long Id { get; set; }
    public string DocumentNo { get; set; }
    public long FormulaId { get; set; }
    public long ColorId { get; set; }
    public string OrderNo { get; set; }
    public string ColorName { get; set; }
    public decimal? DisplayQty { get; set; }
    public decimal ActualQty { get; set; }
    public string OperatorName { get; set; }
    public int Status { get; set; }
    public string StatusText { get; set; }
    public DateTimeOffset? SubmitTime { get; set; }
    public DateTimeOffset? CompleteTime { get; set; }
    public List<WeighingDetailOutput> Details { get; set; } = [];
}

/// <summary>
/// 称料明细输出
/// </summary>
public class WeighingDetailOutput
{
    public long Id { get; set; }
    public long MaterialId { get; set; }
    public string MaterialName { get; set; }
    public decimal Concentration { get; set; }
    public decimal PlannedQty { get; set; }
    public decimal? ActualQty { get; set; }
}

/// <summary>
/// 称料记录查询输入
/// </summary>
public class WeighingRecordQueryInput
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 20;

    /// <summary>
    /// 状态筛选：0=已发送, 1=已接收, 2=已完成, -1=终止, -9=撤回
    /// </summary>
    public int? Status { get; set; }
}

/// <summary>
/// 称料状态更新输入
/// </summary>
public class WeighingStatusInput
{
    public long Id { get; set; }
    public int Status { get; set; }
}

/// <summary>
/// 助剂称量任务输入
/// </summary>
public class WeighingTaskInput
{
    public string OrderNo { get; set; }
    public long ColorId { get; set; }
    public string ColorName { get; set; }
    public string EquipmentName { get; set; }
    public decimal? PlanQty { get; set; }

    /// <summary>
    /// 槽位数量（JSON 字符串）
    /// </summary>
    public string BinQuantities { get; set; }
}

/// <summary>
/// 助剂称量任务输出
/// </summary>
public class WeighingTaskOutput
{
    public long Id { get; set; }
    public string WorkId { get; set; }
    public string OrderNo { get; set; }
    public long ColorId { get; set; }
    public string ColorName { get; set; }
    public string EquipmentName { get; set; }
    public decimal? PlanQty { get; set; }
    public string BinQuantities { get; set; }
    public int Status { get; set; }
    public long? OperatorId { get; set; }
    public string OperatorName { get; set; }
    public int PrintCount { get; set; }
    public DateTimeOffset? SubmitTime { get; set; }
    public DateTime CreatedTime { get; set; }
}
