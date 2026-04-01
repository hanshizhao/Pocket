namespace Pocket.Server.Application.Equipment.Dtos;

/// <summary>
/// 设备输出
/// </summary>
public class EquipmentOutput
{
    /// <summary>
    /// 设备 ID
    /// </summary>
    public long Id { get; set; }

    /// <summary>
    /// 设备编码
    /// </summary>
    public string Code { get; set; }

    /// <summary>
    /// 设备名称
    /// </summary>
    public string Name { get; set; }

    /// <summary>
    /// 备注
    /// </summary>
    public string Remark { get; set; }

    /// <summary>
    /// 创建时间
    /// </summary>
    public DateTime CreatedTime { get; set; }
}
