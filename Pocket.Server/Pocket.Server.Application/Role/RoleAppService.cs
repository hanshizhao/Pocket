using Pocket.Server.Application.Role.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application;

/// <summary>
/// 角色管理 API 服务
/// </summary>
public class RoleAppService : IDynamicApiController
{
    private readonly IRoleService _roleService;

    public RoleAppService(IRoleService roleService)
    {
        _roleService = roleService;
    }

    /// <summary>
    /// 分页查询角色列表
    /// </summary>
    [Authorize]
    public PageOutput<RoleOutput> GetList([FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 20)
    {
        return _roleService.GetList(pageNumber, pageSize);
    }

    /// <summary>
    /// 根据 ID 获取角色
    /// </summary>
    [Authorize]
    public RoleOutput GetById([FromQuery] long id)
    {
        return _roleService.GetById(id);
    }

    /// <summary>
    /// 获取所有角色（不分页）
    /// </summary>
    [Authorize]
    public List<RoleOutput> GetAll()
    {
        return _roleService.GetAll();
    }

    /// <summary>
    /// 新增角色
    /// </summary>
    [Authorize]
    [HttpPost("post")]
    public void Post(RoleInput input)
    {
        _roleService.Create(input);
    }

    /// <summary>
    /// 编辑角色
    /// </summary>
    [Authorize]
    [HttpPut("put")]
    public void Put(RoleInput input)
    {
        _roleService.Update(input);
    }

    /// <summary>
    /// 删除角色
    /// </summary>
    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _roleService.Delete(id);
    }

    /// <summary>
    /// 获取角色权限 ID 列表
    /// </summary>
    [Authorize]
    public List<long> GetPermissions([FromQuery] long roleId)
    {
        return _roleService.GetPermissions(roleId);
    }

    /// <summary>
    /// 设置角色权限
    /// </summary>
    [Authorize]
    public void PostPermissions([FromQuery] long roleId, List<long> permissionIds)
    {
        _roleService.SetPermissions(roleId, permissionIds);
    }
}
