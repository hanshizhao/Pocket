using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 处方化助料明细
/// </summary>
public class FormulaAuxiliary : BaseEntity
{
    /// <summary>
    /// 处方 ID
    /// </summary>
    public long FormulaId { get; set; }

    /// <summary>
    /// 物料（助剂/化学品）ID
    /// </summary>
    public long MaterialId { get; set; }

    /// <summary>
    /// 用量
    /// </summary>
    public decimal Usage { get; set; }

    /// <summary>
    /// 所属处方
    /// </summary>
    public Formula Formula { get; set; }

    /// <summary>
    /// 化助料物料
    /// </summary>
    public Material Material { get; set; }
}
