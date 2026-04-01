namespace Pocket.Server.Application.Equipment.Dtos;

/// <summary>
/// 设备新增/编辑输入
/// </summary>
public class EquipmentInput
{
    /// <summary>
    /// 设备 ID（编辑时传入）
    /// </summary>
    public long? Id { get; set; }

    /// <summary>
    /// 设备编码（唯一）
    /// </summary>
    public string Code { get; set; }

    /// <summary>
    /// 设备名称（唯一）
    /// </summary>
    public string Name { get; set; }

    /// <summary>
    /// 备注
    /// </summary>
    public string Remark { get; set; }
}
