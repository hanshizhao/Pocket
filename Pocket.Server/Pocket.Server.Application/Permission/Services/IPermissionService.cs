using Pocket.Server.Application.Permission.Dtos;

namespace Pocket.Server.Application;

/// <summary>
/// 权限服务接口
/// </summary>
public interface IPermissionService
{
    /// <summary>
    /// 获取权限树
    /// </summary>
    List<PermissionOutput> GetTree();

    /// <summary>
    /// 根据用户 ID 获取权限编码列表
    /// </summary>
    List<string> GetCodesByUserId(long userId);
}
