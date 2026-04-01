namespace Pocket.Server.Application.Process.Dtos;

/// <summary>
/// 工艺节点输出
/// </summary>
public class ProcessNodeOutput
{
    /// <summary>
    /// 节点 ID
    /// </summary>
    public long Id { get; set; }

    /// <summary>
    /// 节点顺序
    /// </summary>
    public int Sequence { get; set; }

    /// <summary>
    /// 节点编码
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
    /// 关联设备 ID 列表
    /// </summary>
    public List<long> EquipmentIds { get; set; } = [];

    /// <summary>
    /// 创建时间
    /// </summary>
    public DateTime CreatedTime { get; set; }
}
