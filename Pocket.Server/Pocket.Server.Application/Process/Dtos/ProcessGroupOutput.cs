namespace Pocket.Server.Application.Process.Dtos;

/// <summary>
/// 工艺路线输出
/// </summary>
public class ProcessGroupOutput
{
    /// <summary>
    /// 路线 ID
    /// </summary>
    public long Id { get; set; }

    /// <summary>
    /// 路线编码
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
    /// 路线中包含的节点列表
    /// </summary>
    public List<ProcessNodeInGroup> Nodes { get; set; } = [];

    /// <summary>
    /// 创建时间
    /// </summary>
    public DateTime CreatedTime { get; set; }
}

/// <summary>
/// 工艺路线中的节点信息
/// </summary>
public class ProcessNodeInGroup
{
    /// <summary>
    /// 节点 ID
    /// </summary>
    public long NodeId { get; set; }

    /// <summary>
    /// 节点名称
    /// </summary>
    public string NodeName { get; set; }

    /// <summary>
    /// 排序序号
    /// </summary>
    public int SortOrder { get; set; }
}
