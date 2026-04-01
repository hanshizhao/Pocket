using System.ComponentModel.DataAnnotations;

namespace Pocket.Server.Application.Auth.Dtos;

/// <summary>
/// 登录输入
/// </summary>
public class LoginInput
{
    /// <summary>
    /// 用户名
    /// </summary>
    [Required(ErrorMessage = "用户名不能为空")]
    [MaxLength(50)]
    public string Username { get; set; }

    /// <summary>
    /// 密码
    /// </summary>
    [Required(ErrorMessage = "密码不能为空")]
    [MaxLength(100)]
    public string Password { get; set; }
}
