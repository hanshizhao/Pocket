using System.Collections.Generic;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 工艺路线实体
/// </summary>
public class ProcessGroup : BaseEntity
{
    /// <summary>
    /// 路线编码（唯一）
    /// </summary>
    public string Code { get; set; }

    /// <summary>
    /// 路线名称
    /// </summary>
    public string Name { get; set; }

    /// <summary>
    /// 备注
    /// </summary>
    public string Remark { get; set; }

    /// <summary>
    /// 包含的工艺节点关联
    /// </summary>
    public List<ProcessMapping> ProcessMappings { get; set; }
}
