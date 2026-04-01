namespace Pocket.Server.Application.Process.Dtos;

/// <summary>
/// 工艺路线新增/编辑输入
/// </summary>
public class ProcessGroupInput
{
    /// <summary>
    /// 路线 ID（编辑时传入）
    /// </summary>
    public long? Id { get; set; }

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
    /// 包含的节点映射列表
    /// </summary>
    public List<NodeMappingInput> NodeMappings { get; set; } = [];
}

/// <summary>
/// 节点映射输入（路线中的节点关联）
/// </summary>
public class NodeMappingInput
{
    /// <summary>
    /// 工艺节点 ID
    /// </summary>
    public long NodeId { get; set; }

    /// <summary>
    /// 排序序号
    /// </summary>
    public int SortOrder { get; set; }
}
