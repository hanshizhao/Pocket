namespace Pocket.Server.Application.User.Dtos;

/// <summary>
/// 用户新增/编辑输入
/// </summary>
public class UserInput
{
    /// <summary>
    /// 用户 ID（编辑时传入）
    /// </summary>
    public long? Id { get; set; }

    /// <summary>
    /// 用户名
    /// </summary>
    public string Username { get; set; }

    /// <summary>
    /// 密码（新增时必填，编辑时留空不修改）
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
}
