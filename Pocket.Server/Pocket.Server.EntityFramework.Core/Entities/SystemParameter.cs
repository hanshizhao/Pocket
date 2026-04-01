using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 系统参数实体
/// </summary>
public class SystemParameter : BaseEntity
{
    /// <summary>
    /// 参数键（唯一）
    /// </summary>
    public string Key { get; set; }

    /// <summary>
    /// 参数值
    /// </summary>
    public string Value { get; set; }

    /// <summary>
    /// 参数描述
    /// </summary>
    public string Description { get; set; }
}
