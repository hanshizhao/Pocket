using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 设备/机台实体
/// </summary>
public class Equipment : BaseEntity
{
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
