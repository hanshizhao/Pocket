using Pocket.Server.Application.Auth.Dtos;

namespace Pocket.Server.Application;

/// <summary>
/// 认证 API 服务
/// </summary>
public class AuthAppService : IDynamicApiController
{
    private readonly IAuthService _authService;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public AuthAppService(IAuthService authService, IHttpContextAccessor httpContextAccessor)
    {
        _authService = authService;
        _httpContextAccessor = httpContextAccessor;
    }

    /// <summary>
    /// 用户登录
    /// </summary>
    /// <param name="input">登录输入</param>
    /// <returns>登录输出（含 Token）</returns>
    [NonUnify]
    public LoginOutput Login(LoginInput input)
    {
        return _authService.Login(input);
    }

    /// <summary>
    /// 获取当前登录用户信息
    /// </summary>
    /// <returns>用户信息</returns>
    [Authorize]
    public LoginOutput GetCurrentUser()
    {
        var userIdClaim = _httpContextAccessor.HttpContext?.User.FindFirst("UserId");
        if (userIdClaim == null || !long.TryParse(userIdClaim.Value, out var userId) || userId <= 0)
        {
            throw Oops.Oh("未登录或登录已过期");
        }
        return _authService.GetCurrentUser(userId);
    }
}
