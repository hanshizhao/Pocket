namespace Pocket.Server.Application.Process.Dtos;

/// <summary>
/// 工艺节点新增/编辑输入
/// </summary>
public class ProcessNodeInput
{
    /// <summary>
    /// 节点 ID（编辑时传入）
    /// </summary>
    public long? Id { get; set; }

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
    /// 关联设备 ID 列表
    /// </summary>
    public List<long> EquipmentIds { get; set; } = [];
}
