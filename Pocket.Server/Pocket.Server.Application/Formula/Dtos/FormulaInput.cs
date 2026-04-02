using System.Collections.Generic;

namespace Pocket.Server.Application.Formula.Dtos;

/// <summary>
/// 处方创建/修改输入
/// </summary>
public class FormulaInput
{
    public long ColorId { get; set; }

    /// <summary>
    /// 处方类型：0=轧染, 1=卷染, 2=溢流
    /// </summary>
    public int Type { get; set; }

    /// <summary>
    /// 毫升数（卷染/溢流可不填）
    /// </summary>
    public decimal? Volume { get; set; }

    // 工艺参数
    public string SemiContinuous { get; set; }
    public string LevelingAgentTime { get; set; }
    public string MotherAlkali { get; set; }
    public string InsurancePowder { get; set; }
    public string FluePowder { get; set; }
    public string Catalyst { get; set; }
    public string FixingAgentTime { get; set; }
    public string AntiWrinkle { get; set; }
    public string WhiteningAgent { get; set; }
    public string SampleRemark { get; set; }
    public string Rework { get; set; }
    public string SampleApproval { get; set; }

    /// <summary>
    /// 染料明细
    /// </summary>
    public List<FormulaDyeInput> Dyes { get; set; } = [];

    /// <summary>
    /// 化助料明细
    /// </summary>
    public List<FormulaAuxiliaryInput> Auxiliaries { get; set; } = [];
}

/// <summary>
/// 染料明细输入
/// </summary>
public class FormulaDyeInput
{
    public long MaterialId { get; set; }
    public decimal Concentration { get; set; }
}

/// <summary>
/// 化助料明细输入
/// </summary>
public class FormulaAuxiliaryInput
{
    public long MaterialId { get; set; }
    public decimal Usage { get; set; }
}
