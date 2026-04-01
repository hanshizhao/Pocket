namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 工艺节点-设备关联（复合主键）
/// </summary>
public class ProcessNodeEquipment
{
    /// <summary>
    /// 工艺节点 ID
    /// </summary>
    public long ProcessNodeId { get; set; }

    /// <summary>
    /// 设备 ID
    /// </summary>
    public long EquipmentId { get; set; }

    /// <summary>
    /// 关联的工艺节点
    /// </summary>
    public ProcessNode ProcessNode { get; set; }

    /// <summary>
    /// 关联的设备
    /// </summary>
    public Equipment Equipment { get; set; }
}
