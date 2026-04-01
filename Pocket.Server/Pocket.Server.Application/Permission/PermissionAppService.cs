using Pocket.Server.Application.Permission.Dtos;

namespace Pocket.Server.Application;

/// <summary>
/// 权限管理 API 服务
/// </summary>
public class PermissionAppService : IDynamicApiController
{
    private readonly IPermissionService _permissionService;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public PermissionAppService(IPermissionService permissionService, IHttpContextAccessor httpContextAccessor)
    {
        _permissionService = permissionService;
        _httpContextAccessor = httpContextAccessor;
    }

    /// <summary>
    /// 获取权限树
    /// </summary>
    [Authorize]
    public List<PermissionOutput> GetTree()
    {
        return _permissionService.GetTree();
    }

    /// <summary>
    /// 获取当前用户的权限编码列表
    /// </summary>
    [Authorize]
    public List<string> GetUserCodes()
    {
        var userIdClaim = _httpContextAccessor.HttpContext?.User.FindFirst("UserId");
        if (userIdClaim == null || !long.TryParse(userIdClaim.Value, out var userId) || userId <= 0)
            throw Oops.Oh("未登录或登录已过期");

        return _permissionService.GetCodesByUserId(userId);
    }
}
