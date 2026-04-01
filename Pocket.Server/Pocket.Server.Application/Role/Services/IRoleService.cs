using Pocket.Server.Application.Role.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application;

/// <summary>
/// 角色服务接口
/// </summary>
public interface IRoleService
{
    /// <summary>
    /// 分页查询角色列表
    /// </summary>
    PageOutput<RoleOutput> GetList(int pageNumber = 1, int pageSize = 20);

    /// <summary>
    /// 根据 ID 获取角色
    /// </summary>
    RoleOutput GetById(long id);

    /// <summary>
    /// 获取所有角色（不分页）
    /// </summary>
    List<RoleOutput> GetAll();

    /// <summary>
    /// 创建角色
    /// </summary>
    void Create(RoleInput input);

    /// <summary>
    /// 更新角色
    /// </summary>
    void Update(RoleInput input);

    /// <summary>
    /// 删除角色
    /// </summary>
    void Delete(long id);

    /// <summary>
    /// 获取角色权限 ID 列表
    /// </summary>
    List<long> GetPermissions(long roleId);

    /// <summary>
    /// 设置角色权限
    /// </summary>
    void SetPermissions(long roleId, List<long> permissionIds);
}
