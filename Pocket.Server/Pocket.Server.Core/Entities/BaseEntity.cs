using Furion.DatabaseAccessor;

namespace Pocket.Server.Core.Entities;

/// <summary>
/// 审计基类，提供创建人/更新人追踪
/// </summary>
public abstract class BaseEntity : Entity<long>
{
    /// <summary>
    /// 创建人 ID
    /// </summary>
    public long? CreatedBy { get; set; }

    /// <summary>
    /// 更新人 ID
    /// </summary>
    public long? UpdatedBy { get; set; }
}
