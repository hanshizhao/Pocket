using Pocket.Server.Application.Permission.Dtos;
using Pocket.Server.EntityFramework.Core;
using PermissionEntity = Pocket.Server.EntityFramework.Core.Entities.Permission;
using RolePermissionEntity = Pocket.Server.EntityFramework.Core.Entities.RolePermission;
using UserEntity = Pocket.Server.EntityFramework.Core.Entities.User;

namespace Pocket.Server.Application;

/// <summary>
/// 权限服务实现
/// </summary>
public class PermissionService : IPermissionService, IScoped
{
    private readonly IRepository<PermissionEntity> _permissionRepository;
    private readonly IRepository<UserEntity> _userRepository;
    private readonly DefaultDbContext _dbContext;

    public PermissionService(
        IRepository<PermissionEntity> permissionRepository,
        IRepository<UserEntity> userRepository,
        DefaultDbContext dbContext)
    {
        _permissionRepository = permissionRepository;
        _userRepository = userRepository;
        _dbContext = dbContext;
    }

    /// <summary>
    /// 获取权限树
    /// </summary>
    public List<PermissionOutput> GetTree()
    {
        var all = _permissionRepository.AsQueryable(false)
            .OrderBy(p => p.Sort)
            .Select(p => new PermissionOutput
            {
                Id = p.Id,
                ParentId = p.ParentId,
                Name = p.Name,
                Code = p.Code,
                Type = p.Type,
                Path = p.Path,
                Icon = p.Icon,
                Sort = p.Sort
            })
            .ToList();

        return BuildTree(all, null);
    }

    /// <summary>
    /// 根据用户 ID 获取权限编码列表
    /// </summary>
    public List<string> GetCodesByUserId(long userId)
    {
        var user = _userRepository.AsQueryable(false)
            .Where(u => u.Id == userId)
            .Select(u => new { u.RoleId })
            .FirstOrDefault();

        if (user == null)
            throw Oops.Oh("用户不存在");

        if (user.RoleId == null)
            return [];

        return (from rp in _dbContext.Set<RolePermissionEntity>()
                join p in _dbContext.Set<PermissionEntity>() on rp.PermissionId equals p.Id
                where rp.RoleId == user.RoleId
                select p.Code).Distinct().ToList();
    }

    /// <summary>
    /// 构建权限树（O(n) 复杂度 + 深度保护 + 循环引用检测）
    /// </summary>
    private const int MaxTreeDepth = 20;

    private static List<PermissionOutput> BuildTree(List<PermissionOutput> all, long? rootParentId)
    {
        var lookup = all.ToLookup(p => p.ParentId);
        var visited = new HashSet<long>();

        List<PermissionOutput> Build(long? parentId, int depth)
        {
            if (depth > MaxTreeDepth)
                throw new InvalidOperationException("权限树层级超过最大深度限制，可能存在循环引用");

            var result = new List<PermissionOutput>();
            foreach (var p in lookup[parentId])
            {
                if (!visited.Add(p.Id))
                    continue; // 跳过循环引用
                p.Children = Build(p.Id, depth + 1);
                result.Add(p);
            }
            return result;
        }

        return Build(rootParentId, 0);
    }
}
