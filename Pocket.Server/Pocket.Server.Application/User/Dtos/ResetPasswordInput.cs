namespace Pocket.Server.Application.User.Dtos;

/// <summary>
/// 重置密码输入
/// </summary>
public class ResetPasswordInput
{
    /// <summary>
    /// 用户 ID
    /// </summary>
    public long Id { get; set; }

    /// <summary>
    /// 新密码
    /// </summary>
    public string NewPassword { get; set; }
}
