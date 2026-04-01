using System.Collections.Generic;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 工艺节点实体
/// </summary>
public class ProcessNode : BaseEntity
{
    /// <summary>
    /// 节点顺序
    /// </summary>
    public int Sequence { get; set; }

    /// <summary>
    /// 节点编码（唯一）
    /// </summary>
    public string Code { get; set; }

    /// <summary>
    /// 节点名称
    /// </summary>
    public string Name { get; set; }

    /// <summary>
    /// 备注
    /// </summary>
    public string Remark { get; set; }

    /// <summary>
    /// 所属工艺路线关联
    /// </summary>
    public List<ProcessMapping> ProcessMappings { get; set; }

    /// <summary>
    /// 关联设备
    /// </summary>
    public List<ProcessNodeEquipment> NodeEquipments { get; set; }
}
