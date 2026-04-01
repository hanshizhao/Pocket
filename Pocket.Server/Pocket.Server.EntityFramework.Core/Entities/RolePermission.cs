namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 角色-权限多对多关联实体（复合键：RoleId + PermissionId）
/// </summary>
public class RolePermission
{
    /// <summary>
    /// 角色 ID
    /// </summary>
    public long RoleId { get; set; }

    /// <summary>
    /// 权限 ID
    /// </summary>
    public long PermissionId { get; set; }

    /// <summary>
    /// 导航属性 — 角色
    /// </summary>
    public Role Role { get; set; }

    /// <summary>
    /// 导航属性 — 权限
    /// </summary>
    public Permission Permission { get; set; }
}
