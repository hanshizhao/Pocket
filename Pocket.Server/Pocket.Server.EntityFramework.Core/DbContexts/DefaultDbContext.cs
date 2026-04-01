using Furion.DatabaseAccessor;
using Microsoft.EntityFrameworkCore;
using Pocket.Server.Core.Entities;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core;

[AppDbContext("Pocket.Server", DbProvider.MySqlOfficial)]
public class DefaultDbContext : AppDbContext<DefaultDbContext>
{
    public DefaultDbContext(DbContextOptions<DefaultDbContext> options) : base(options)
    {
    }

    /// <summary>
    /// 角色-权限关联表（复合键，需手动注册）
    /// </summary>
    public DbSet<RolePermission> RolePermissions { get; set; }

    /// <summary>
    /// 工艺路线-节点关联表（复合键，需手动注册）
    /// </summary>
    public DbSet<ProcessMapping> ProcessMappings { get; set; }

    /// <summary>
    /// 工艺节点-设备关联表（复合键，需手动注册）
    /// </summary>
    public DbSet<ProcessNodeEquipment> ProcessNodeEquipments { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // 应用所有 IEntityTypeConfiguration 配置
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(DefaultDbContext).Assembly);

        // 为所有继承 BaseEntity 的实体统一配置 CreatedTime 默认值
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (typeof(BaseEntity).IsAssignableFrom(entityType.ClrType))
            {
                var createdTimeProperty = entityType.FindProperty("CreatedTime");
                if (createdTimeProperty != null)
                {
                    createdTimeProperty.SetDefaultValueSql("CURRENT_TIMESTAMP");
                }
            }
        }
    }
}
