namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 工艺路线-节点关联（复合主键）
/// </summary>
public class ProcessMapping
{
    /// <summary>
    /// 工艺路线 ID
    /// </summary>
    public long ProcessGroupId { get; set; }

    /// <summary>
    /// 工艺节点 ID
    /// </summary>
    public long ProcessNodeId { get; set; }

    /// <summary>
    /// 排序序号
    /// </summary>
    public int SortOrder { get; set; }

    /// <summary>
    /// 所属工艺路线
    /// </summary>
    public ProcessGroup ProcessGroup { get; set; }

    /// <summary>
    /// 关联的工艺节点
    /// </summary>
    public ProcessNode ProcessNode { get; set; }
}
