using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 用户实体
/// </summary>
public class User : BaseEntity
{
    /// <summary>
    /// 用户名
    /// </summary>
    public string Username { get; set; }

    /// <summary>
    /// 密码（BCrypt 哈希）
    /// </summary>
    public string Password { get; set; }

    /// <summary>
    /// 真实姓名
    /// </summary>
    public string RealName { get; set; }

    /// <summary>
    /// 手机号
    /// </summary>
    public string Phone { get; set; }

    /// <summary>
    /// 部门
    /// </summary>
    public string Department { get; set; }

    /// <summary>
    /// 角色 ID
    /// </summary>
    public long? RoleId { get; set; }

    /// <summary>
    /// 状态：1=启用，0=禁用
    /// </summary>
    public int Status { get; set; } = 1;

    /// <summary>
    /// 导航属性 — 所属角色
    /// </summary>
    public Role Role { get; set; }
}
