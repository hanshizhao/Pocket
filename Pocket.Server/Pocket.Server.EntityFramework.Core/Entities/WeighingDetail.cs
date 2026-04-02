using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 称料明细
/// </summary>
public class WeighingDetail : BaseEntity
{
    /// <summary>
    /// 称料单号
    /// </summary>
    public string DocumentNo { get; set; }

    /// <summary>
    /// 物料 ID
    /// </summary>
    public long MaterialId { get; set; }

    /// <summary>
    /// 浓度
    /// </summary>
    public decimal Concentration { get; set; }

    /// <summary>
    /// 计划用量
    /// </summary>
    public decimal PlannedQty { get; set; }

    /// <summary>
    /// 实际用量
    /// </summary>
    public decimal? ActualQty { get; set; }

    // Navigation properties
    public WeighingRecord Record { get; set; }
    public Material Material { get; set; }
}
