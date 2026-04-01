using Pocket.Server.Application.Auth.Dtos;

namespace Pocket.Server.Application;

/// <summary>
/// 认证服务接口
/// </summary>
public interface IAuthService
{
    /// <summary>
    /// 用户登录
    /// </summary>
    /// <param name="input">登录输入</param>
    /// <returns>登录输出（含 Token）</returns>
    LoginOutput Login(LoginInput input);

    /// <summary>
    /// 获取当前登录用户信息
    /// </summary>
    /// <param name="userId">用户 ID</param>
    /// <returns>用户信息</returns>
    LoginOutput GetCurrentUser(long userId);
}
