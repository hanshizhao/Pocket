namespace Pocket.Server.Application.Role.Dtos;

/// <summary>
/// 角色新增/编辑输入
/// </summary>
public class RoleInput
{
    /// <summary>
    /// 角色 ID（编辑时传入）
    /// </summary>
    public long? Id { get; set; }

    /// <summary>
    /// 角色名称
    /// </summary>
    public string Name { get; set; }

    /// <summary>
    /// 角色编码
    /// </summary>
    public string Code { get; set; }

    /// <summary>
    /// 角色描述
    /// </summary>
    public string Description { get; set; }

    /// <summary>
    /// 权限 ID 列表
    /// </summary>
    public List<long> PermissionIds { get; set; }
}
