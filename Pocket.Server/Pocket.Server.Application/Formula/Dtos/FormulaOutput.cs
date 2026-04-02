using System;
using System.Collections.Generic;

namespace Pocket.Server.Application.Formula.Dtos;

/// <summary>
/// 处方输出
/// </summary>
public class FormulaOutput
{
    public long Id { get; set; }
    public long ColorId { get; set; }
    public string ColorName { get; set; }
    public string OrderNo { get; set; }
    public string Customer { get; set; }
    public string Spec { get; set; }
    public string Shade { get; set; }
    public string LightSource { get; set; }
    public string BatchCount { get; set; }
    public string GreyFabric { get; set; }
    public string Equipment { get; set; }
    public string Speed { get; set; }

    /// <summary>
    /// 处方类型：0=轧染, 1=卷染, 2=溢流
    /// </summary>
    public int Type { get; set; }

    public string TypeText { get; set; }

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
    /// 处方状态：0=未完成, 1=已完成, 2=已使用
    /// </summary>
    public int Status { get; set; }

    public string StatusText { get; set; }

    public DateTimeOffset? PostDate { get; set; }

    public DateTime CreatedTime { get; set; }

    public List<FormulaDyeOutput> Dyes { get; set; } = [];

    public List<FormulaAuxiliaryOutput> Auxiliaries { get; set; } = [];

    public ProcessExecutionSheetOutput ExecutionSheet { get; set; }
}

/// <summary>
/// 染料明细输出
/// </summary>
public class FormulaDyeOutput
{
    public long Id { get; set; }
    public long MaterialId { get; set; }
    public string MaterialName { get; set; }
    public decimal Usage { get; set; }
    public decimal Concentration { get; set; }
    public decimal? OriginalConc { get; set; }
}

/// <summary>
/// 化助料明细输出
/// </summary>
public class FormulaAuxiliaryOutput
{
    public long Id { get; set; }
    public long MaterialId { get; set; }
    public string MaterialName { get; set; }
    public decimal Usage { get; set; }
}

/// <summary>
/// 工艺执行单输出
/// </summary>
public class ProcessExecutionSheetOutput
{
    public long Id { get; set; }
    public string VacuumTemp { get; set; }
    public string PHValue { get; set; }
    public decimal? MaterialQty { get; set; }
    public decimal? CombinedQty { get; set; }
    public decimal? LiquidQty { get; set; }
    public string PostTreat1 { get; set; }
    public string PostTreat2 { get; set; }
    public string PostTreat3 { get; set; }
    public string EmptyMethod { get; set; }
    public string Level { get; set; }
    public string WaterPressure { get; set; }
    public string OperatorName { get; set; }
    public DateTimeOffset? OperationDate { get; set; }
}
