using Pocket.Server.Core.Entities;
using System.Collections.Generic;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 处方染料明细
/// </summary>
public class FormulaDye : BaseEntity
{
    /// <summary>
    /// 处方 ID
    /// </summary>
    public long FormulaId { get; set; }

    /// <summary>
    /// 物料（染料）ID
    /// </summary>
    public long MaterialId { get; set; }

    /// <summary>
    /// 用量（轧染：浓度 × 毫升数 / 1000；卷染/溢流：等于浓度）
    /// </summary>
    public decimal Usage { get; set; }

    /// <summary>
    /// 浓度
    /// </summary>
    public decimal Concentration { get; set; }

    /// <summary>
    /// 原始浓度
    /// </summary>
    public decimal? OriginalConc { get; set; }

    /// <summary>
    /// 所属处方
    /// </summary>
    public Formula Formula { get; set; }

    /// <summary>
    /// 染料物料
    /// </summary>
    public Material Material { get; set; }

    /// <summary>
    /// 修正记录
    /// </summary>
    public List<FormulaCorrection> Corrections { get; set; }
}
