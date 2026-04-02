using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 处方染料修正记录
/// </summary>
public class FormulaCorrection : BaseEntity
{
    /// <summary>
    /// 染料明细 ID
    /// </summary>
    public long FormulaDyeId { get; set; }

    /// <summary>
    /// 替换物料 ID
    /// </summary>
    public long MaterialId { get; set; }

    /// <summary>
    /// 修正系数
    /// </summary>
    public decimal Coefficient { get; set; }

    /// <summary>
    /// 修正后浓度
    /// </summary>
    public decimal CorrectedConc { get; set; }

    /// <summary>
    /// 状态
    /// </summary>
    public string Status { get; set; }

    /// <summary>
    /// 所属染料明细
    /// </summary>
    public FormulaDye FormulaDye { get; set; }

    /// <summary>
    /// 替换物料
    /// </summary>
    public Material Material { get; set; }
}
