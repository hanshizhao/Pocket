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
    public int? CompletionStatus { get; set; }

    /// <summary>
    /// 排产状态：null/未排产=未排产, 已排产=已排产
    /// </summary>
    public string SchedulingStatus { get; set; }

    public Contract Contract { get; set; }
}
