using Pocket.Server.Application.Role.Dtos;
using Pocket.Server.Core.Models;
using Pocket.Server.EntityFramework.Core;
using PermissionEntity = Pocket.Server.EntityFramework.Core.Entities.Permission;
using RoleEntity = Pocket.Server.EntityFramework.Core.Entities.Role;
using RolePermissionEntity = Pocket.Server.EntityFramework.Core.Entities.RolePermission;
using UserEntity = Pocket.Server.EntityFramework.Core.Entities.User;

namespace Pocket.Server.Application;

/// <summary>
/// 角色服务实现
/// </summary>
public class RoleService : IRoleService, IScoped
{
    private readonly IRepository<RoleEntity> _roleRepository;
    private readonly IRepository<UserEntity> _userRepository;
    private readonly DefaultDbContext _dbContext;

    public RoleService(
        IRepository<RoleEntity> roleRepository,
        IRepository<UserEntity> userRepository,
        DefaultDbContext dbContext)
    {
        _roleRepository = roleRepository;
        _userRepository = userRepository;
        _dbContext = dbContext;
    }

    /// <summary>
    /// 分页查询角色列表
    /// </summary>
    public PageOutput<RoleOutput> GetList(int pageNumber = 1, int pageSize = 20)
    {
        pageNumber = Math.Max(1, pageNumber);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var query = _roleRepository.AsQueryable(false);

        var total = query.Count();
        var items = query
            .OrderByDescending(r => r.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new RoleOutput
            {
                Id = r.Id,
                Name = r.Name,
                Code = r.Code,
                Description = r.Description,
                CreatedTime = r.CreatedTime.DateTime
            })
            .ToList();

        return PageOutput<RoleOutput>.Create(pageNumber, pageSize, total, items);
    }

    /// <summary>
    /// 根据 ID 获取角色
    /// </summary>
    public RoleOutput GetById(long id)
    {
        var role = _roleRepository.Find(id);
        if (role == null)
            throw Oops.Oh("角色不存在");

        return new RoleOutput
        {
            Id = role.Id,
            Name = role.Name,
            Code = role.Code,
            Description = role.Description,
            CreatedTime = role.CreatedTime.DateTime
        };
    }

    /// <summary>
    /// 获取所有角色（不分页）
    /// </summary>
    public List<RoleOutput> GetAll()
    {
        return _roleRepository.AsQueryable(false)
            .OrderBy(r => r.Id)
            .Select(r => new RoleOutput
            {
                Id = r.Id,
                Name = r.Name,
                Code = r.Code,
                Description = r.Description,
                CreatedTime = r.CreatedTime.DateTime
            })
            .ToList();
    }

    /// <summary>
    /// 创建角色
    /// </summary>
    public void Create(RoleInput input)
    {
        if (_roleRepository.AsQueryable().Any(r => r.Code == input.Code))
            throw Oops.Oh("角色编码已存在");

        // 验证权限 ID 是否存在
        if (input.PermissionIds != null && input.PermissionIds.Count > 0)
        {
            var validCount = _dbContext.Set<PermissionEntity>()
                .Count(p => input.PermissionIds.Contains(p.Id));
            if (validCount != input.PermissionIds.Count)
                throw Oops.Oh("部分权限 ID 不存在");
        }

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            var role = new RoleEntity
            {
                Name = input.Name,
                Code = input.Code,
                Description = input.Description
            };

            _roleRepository.Insert(role);

            // 创建角色权限关联
            if (input.PermissionIds != null && input.PermissionIds.Count > 0)
            {
                foreach (var permissionId in input.PermissionIds)
                {
                    _dbContext.Set<RolePermissionEntity>().Add(new RolePermissionEntity
                    {
                        RoleId = role.Id,
                        PermissionId = permissionId
                    });
                }
                _dbContext.SaveChanges();
            }

            transaction.Commit();
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    /// <summary>
    /// 更新角色
    /// </summary>
    public void Update(RoleInput input)
    {
        if (input.Id == null)
            throw Oops.Oh("角色 ID 不能为空");

        var role = _roleRepository.Find(input.Id.Value);
        if (role == null)
            throw Oops.Oh("角色不存在");

        // 检查编码唯一性（排除自身）
        if (_roleRepository.AsQueryable().Any(r => r.Code == input.Code && r.Id != input.Id.Value))
            throw Oops.Oh("角色编码已存在");

        role.Name = input.Name;
        role.Code = input.Code;
        role.Description = input.Description;

        _roleRepository.Update(role);
    }

    /// <summary>
    /// 删除角色
    /// </summary>
    public void Delete(long id)
    {
        var role = _roleRepository.Find(id);
        if (role == null)
            throw Oops.Oh("角色不存在");

        // 检查是否有用户关联此角色
        if (_userRepository.AsQueryable().Any(u => u.RoleId == id))
            throw Oops.Oh("该角色下存在用户，无法删除");

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            // 删除角色权限关联
            var rolePermissions = _dbContext.Set<RolePermissionEntity>()
                .Where(rp => rp.RoleId == id)
                .ToList();
            _dbContext.Set<RolePermissionEntity>().RemoveRange(rolePermissions);
            _dbContext.SaveChanges();

            _roleRepository.Delete(role);

            transaction.Commit();
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    /// <summary>
    /// 获取角色权限 ID 列表
    /// </summary>
    public List<long> GetPermissions(long roleId)
    {
        return _dbContext.Set<RolePermissionEntity>()
            .Where(rp => rp.RoleId == roleId)
            .Select(rp => rp.PermissionId)
            .ToList();
    }

    /// <summary>
    /// 设置角色权限
    /// </summary>
    public void SetPermissions(long roleId, List<long> permissionIds)
    {
        var role = _roleRepository.Find(roleId);
        if (role == null)
            throw Oops.Oh("角色不存在");

        // 验证权限 ID 是否存在
        if (permissionIds != null && permissionIds.Count > 0)
        {
            var validCount = _dbContext.Set<PermissionEntity>()
                .Count(p => permissionIds.Contains(p.Id));
            if (validCount != permissionIds.Count)
                throw Oops.Oh("部分权限 ID 不存在");
        }

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            // 删除旧的权限关联
            var existing = _dbContext.Set<RolePermissionEntity>()
                .Where(rp => rp.RoleId == roleId)
                .ToList();
            _dbContext.Set<RolePermissionEntity>().RemoveRange(existing);

            // 添加新的权限关联
            if (permissionIds != null && permissionIds.Count > 0)
            {
                foreach (var permissionId in permissionIds)
                {
                    _dbContext.Set<RolePermissionEntity>().Add(new RolePermissionEntity
                    {
                        RoleId = roleId,
                        PermissionId = permissionId
                    });
                }
            }

            _dbContext.SaveChanges();
            transaction.Commit();
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }
}
