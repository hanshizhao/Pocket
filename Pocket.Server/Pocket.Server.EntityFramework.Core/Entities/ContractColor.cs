using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

public class ContractColor : BaseEntity
{
    public long ContractId { get; set; }
    public string Name { get; set; }
    public string Assessment { get; set; }
    public string DemandQty { get; set; }
    public string InputQty { get; set; }
    public decimal? PreQuotePrice { get; set; }
    public decimal? OrderPrice { get; set; }

    // 预留字段
    public string AccumulatedInput { get; set; }
    public string FirstGradeRate { get; set; }

    /// <summary>
    /// 完结状态：'已完结'/'未完结'
    /// </summary>
    public string CompletionStatus { get; set; }

    /// <summary>
    /// 排产状态：null/未排产=未排产, 已排产=已排产
    /// </summary>
    public string SchedulingStatus { get; set; }

    /// <summary>
    /// 累计入库总量
    /// </summary>
    public decimal CumulativeTotal { get; set; }

    /// <summary>
    /// 累计一等品量
    /// </summary>
    public decimal CumulativeFirstGrade { get; set; }

    /// <summary>
    /// 成本
    /// </summary>
    public decimal Cost { get; set; }

    /// <summary>
    /// 其他成本（可选）
    /// </summary>
    public decimal? OtherCost { get; set; }

    /// <summary>
    /// 乐观并发标记
    /// </summary>
    public byte[] RowVersion { get; set; }

    public Contract Contract { get; set; }
}
