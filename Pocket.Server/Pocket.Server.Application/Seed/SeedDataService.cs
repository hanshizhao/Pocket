using Microsoft.Extensions.Logging;
using Pocket.Server.Application.SystemConfig.Services;
using Pocket.Server.EntityFramework.Core;
using RoleEntity = Pocket.Server.EntityFramework.Core.Entities.Role;
using UserEntity = Pocket.Server.EntityFramework.Core.Entities.User;
using PermissionEntity = Pocket.Server.EntityFramework.Core.Entities.Permission;
using RolePermissionEntity = Pocket.Server.EntityFramework.Core.Entities.RolePermission;

namespace Pocket.Server.Application.Seed;

/// <summary>
/// 种子数据服务 — 按依赖顺序初始化 Permission → Role → RolePermission → User → SystemConfig
/// </summary>
public class SeedDataService : IScoped
{
    private readonly IRepository<RoleEntity> _roleRepo;
    private readonly IRepository<UserEntity> _userRepo;
    private readonly IRepository<PermissionEntity> _permRepo;
    private readonly DefaultDbContext _dbContext;
    private readonly ISystemConfigService _systemConfigService;
    private readonly ILogger<SeedDataService> _logger;

    private const long AdminRoleId = 101;
    private const int TotalPermissionCount = 25;

    public SeedDataService(
        IRepository<RoleEntity> roleRepo,
        IRepository<UserEntity> userRepo,
        IRepository<PermissionEntity> permRepo,
        DefaultDbContext dbContext,
        ISystemConfigService systemConfigService,
        ILogger<SeedDataService> logger)
    {
        _roleRepo = roleRepo;
        _userRepo = userRepo;
        _permRepo = permRepo;
        _dbContext = dbContext;
        _systemConfigService = systemConfigService;
        _logger = logger;
    }

    public void Seed()
    {
        try
        {
            SeedPermissions();
            SeedRoles();
            SeedAdminUser();
            SeedSystemConfig();
            _logger.LogInformation("种子数据初始化完成");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "种子数据初始化失败");
            throw;
        }
    }

    private void SeedPermissions()
    {
        if (_permRepo.AsQueryable().Any()) return;

        var permissions = new List<PermissionEntity>
        {
            // 系统管理（目录 → 菜单 → 按钮）
            new() { Id = 1,  Name = "系统管理", Code = "system",        Type = 1, Path = "/system",              Icon = "setting",         Sort = 1 },
            new() { Id = 2,  Name = "用户管理", Code = "system:user",   Type = 2, Path = "/system/user",         Icon = "usergroup",       Sort = 1, ParentId = 1 },
            new() { Id = 3,  Name = "新增用户", Code = "user:create",   Type = 3, Sort = 1, ParentId = 2 },
            new() { Id = 4,  Name = "编辑用户", Code = "user:update",   Type = 3, Sort = 2, ParentId = 2 },
            new() { Id = 5,  Name = "删除用户", Code = "user:delete",   Type = 3, Sort = 3, ParentId = 2 },
            new() { Id = 6,  Name = "角色管理", Code = "system:role",   Type = 2, Path = "/system/role",         Icon = "user-circle",     Sort = 2, ParentId = 1 },
            new() { Id = 7,  Name = "新增角色", Code = "role:create",   Type = 3, Sort = 1, ParentId = 6 },
            new() { Id = 8,  Name = "编辑角色", Code = "role:update",   Type = 3, Sort = 2, ParentId = 6 },
            new() { Id = 9,  Name = "删除角色", Code = "role:delete",   Type = 3, Sort = 3, ParentId = 6 },

            // 主数据
            new() { Id = 10, Name = "主数据",   Code = "master",              Type = 1, Path = "/master",               Icon = "server",          Sort = 2 },
            new() { Id = 11, Name = "物料管理", Code = "master:material",     Type = 2, Path = "/master/material",      Icon = "shop",            Sort = 1, ParentId = 10 },
            new() { Id = 12, Name = "机台管理", Code = "master:equipment",    Type = 2, Path = "/master/equipment",     Icon = "control-platform",Sort = 2, ParentId = 10 },
            new() { Id = 13, Name = "工艺管理", Code = "master:process",      Type = 2, Path = "/master/process",       Icon = "root-list",       Sort = 3, ParentId = 10 },

            // 销售管理
            new() { Id = 14, Name = "销售管理", Code = "sales",               Type = 1, Path = "/sales",                Icon = "cart",            Sort = 3 },
            new() { Id = 15, Name = "报价管理", Code = "sales:offer",         Type = 2, Path = "/sales/offer",          Icon = "file-icon",       Sort = 1, ParentId = 14 },
            new() { Id = 16, Name = "合同管理", Code = "sales:contract",      Type = 2, Path = "/sales/contract",       Icon = "file-paste",      Sort = 2, ParentId = 14 },

            // 生产管理
            new() { Id = 17, Name = "生产管理", Code = "production",          Type = 1, Path = "/production",           Icon = "precise-monitor", Sort = 4 },
            new() { Id = 18, Name = "处方管理", Code = "production:formula",  Type = 2, Path = "/production/formula",   Icon = "file-icon",       Sort = 1, ParentId = 17 },
            new() { Id = 19, Name = "生产计划", Code = "production:plan",     Type = 2, Path = "/production/plan",      Icon = "calendar",        Sort = 2, ParentId = 17 },
            new() { Id = 20, Name = "称料管理", Code = "production:weighing", Type = 2, Path = "/production/weighing",  Icon = "swap",            Sort = 3, ParentId = 17 },
            new() { Id = 21, Name = "助剂称量", Code = "production:weighing-task", Type = 2, Path = "/production/weighing-task", Icon = "swap", Sort = 4, ParentId = 17 },

            // 质量成本
            new() { Id = 22, Name = "质量成本", Code = "quality",             Type = 1, Path = "/quality",              Icon = "chart-bar",       Sort = 5 },
            new() { Id = 23, Name = "质检入库", Code = "quality:warehouse",   Type = 2, Path = "/quality/warehouse",    Icon = "warehouse",       Sort = 1, ParentId = 22 },
            new() { Id = 24, Name = "消耗统计", Code = "quality:consumption", Type = 2, Path = "/quality/consumption",  Icon = "chart-line",      Sort = 2, ParentId = 22 },
            new() { Id = 25, Name = "数据报表", Code = "quality:dashboard",   Type = 2, Path = "/quality/dashboard",    Icon = "dashboard",       Sort = 3, ParentId = 22 },
        };

        foreach (var p in permissions) _permRepo.Insert(p);
    }

    private void SeedRoles()
    {
        if (_roleRepo.AsQueryable().Any()) return;

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            var roles = new List<RoleEntity>
            {
                new() { Id = AdminRoleId, Name = "管理员",   Code = "ADMIN",           Description = "系统管理员，拥有所有权限" },
                new() { Id = 102, Name = "业务员",    Code = "SALES",           Description = "报价创建、合同管理" },
                new() { Id = 103, Name = "合同审核",  Code = "CONTRACT_REVIEW", Description = "合同审核" },
                new() { Id = 104, Name = "化验室",    Code = "LAB",             Description = "报价定价、处方管理、物料管理" },
                new() { Id = 105, Name = "生产车间",  Code = "PRODUCTION",      Description = "生产计划、称料、质检入库" },
                new() { Id = 106, Name = "技术审核",  Code = "TECH",            Description = "报价技术审核" },
                new() { Id = 107, Name = "总经理",    Code = "BOSS",            Description = "报价最终审核" },
            };

            foreach (var r in roles) _roleRepo.Insert(r);

            // 管理员角色拥有所有权限
            for (var pid = 1; pid <= TotalPermissionCount; pid++)
            {
                _dbContext.Set<RolePermissionEntity>().Add(new RolePermissionEntity
                {
                    RoleId = AdminRoleId,
                    PermissionId = pid
                });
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

    private void SeedAdminUser()
    {
        if (_userRepo.AsQueryable().Any(u => u.Username == "admin")) return;

        _userRepo.Insert(new UserEntity
        {
            Id = 1001,
            Username = "admin",
            Password = BCrypt.Net.BCrypt.HashPassword("admin123"),
            RealName = "系统管理员",
            Department = "管理员",
            RoleId = AdminRoleId,
            Status = 1  // 1=启用
        });
        _dbContext.SaveChanges();
    }

    private void SeedSystemConfig()
    {
        _systemConfigService.SeedDefaults();
    }
}
