using System;
using System.Collections.Generic;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 处方实体（染色配方）
/// </summary>
public class Formula : BaseEntity
{
    /// <summary>
    /// 关联色位 ID
    /// </summary>
    public long ColorId { get; set; }

    /// <summary>
    /// 订单号
    /// </summary>
    public string OrderNo { get; set; }

    /// <summary>
    /// 客户
    /// </summary>
    public string Customer { get; set; }

    /// <summary>
    /// 规格
    /// </summary>
    public string Spec { get; set; }

    /// <summary>
    /// 色名
    /// </summary>
    public string Shade { get; set; }

    /// <summary>
    /// 光源
    /// </summary>
    public string LightSource { get; set; }

    /// <summary>
    /// 缸数
    /// </summary>
    public string BatchCount { get; set; }

    /// <summary>
    /// 坯布
    /// </summary>
    public string GreyFabric { get; set; }

    /// <summary>
    /// 设备
    /// </summary>
    public string Equipment { get; set; }

    /// <summary>
    /// 车速
    /// </summary>
    public string Speed { get; set; }

    /// <summary>
    /// 处方类型：0=轧染, 1=卷染, 2=溢流
    /// </summary>
    public int Type { get; set; }

    /// <summary>
    /// 毫升数（卷染/溢流为 null）
    /// </summary>
    public decimal? Volume { get; set; }

    /// <summary>
    /// 半连续
    /// </summary>
    public string SemiContinuous { get; set; }

    /// <summary>
    /// 匀染剂时间
    /// </summary>
    public string LevelingAgentTime { get; set; }

    /// <summary>
    /// 母碱
    /// </summary>
    public string MotherAlkali { get; set; }

    /// <summary>
    /// 保险粉
    /// </summary>
    public string InsurancePowder { get; set; }

    /// <summary>
    /// 烟粉
    /// </summary>
    public string FluePowder { get; set; }

    /// <summary>
    /// 催化剂
    /// </summary>
    public string Catalyst { get; set; }

    /// <summary>
    /// 固色剂时间
    /// </summary>
    public string FixingAgentTime { get; set; }

    /// <summary>
    /// 防皱剂
    /// </summary>
    public string AntiWrinkle { get; set; }

    /// <summary>
    /// 荧光增白剂
    /// </summary>
    public string WhiteningAgent { get; set; }

    /// <summary>
    /// 打样备注
    /// </summary>
    public string SampleRemark { get; set; }

    /// <summary>
    /// 返修
    /// </summary>
    public string Rework { get; set; }

    /// <summary>
    /// 打样确认
    /// </summary>
    public string SampleApproval { get; set; }

    /// <summary>
    /// 处方状态：0=未完成, 1=已完成, 2=已使用（已投入生产）
    /// </summary>
    public int Status { get; set; }

    /// <summary>
    /// 投入生产日期
    /// </summary>
    public DateTimeOffset? PostDate { get; set; }

    /// <summary>
    /// 软删除标记
    /// </summary>
    public bool IsDeleted { get; set; }

    /// <summary>
    /// 关联色位
    /// </summary>
    public ContractColor Color { get; set; }

    /// <summary>
    /// 染料明细
    /// </summary>
    public List<FormulaDye> Dyes { get; set; }

    /// <summary>
    /// 化助料明细
    /// </summary>
    public List<FormulaAuxiliary> Auxiliaries { get; set; }

    /// <summary>
    /// 工艺执行单
    /// </summary>
    public ProcessExecutionSheet ExecutionSheet { get; set; }
}
