using Furion.DatabaseAccessor;

namespace Pocket.Server.Core.Entities;

/// <summary>
/// 审计基类，提供创建人/更新人追踪。
/// 注意：Furion Entity 基类的 CreatedTime/UpdatedTime 为 DateTimeOffset，
/// MySQL EF Provider 将其映射为 datetime（不存储时区偏移），
/// 应用层统一使用 UTC 时间，偏移量隐含为 +0。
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
