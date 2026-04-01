using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

/// <summary>
/// Role 实体 Fluent API 配置
/// </summary>
public class RoleConfig : IEntityTypeConfiguration<Role>
{
    public void Configure(EntityTypeBuilder<Role> builder)
    {
        builder.ToTable("Role");

        // 角色编码唯一索引
        builder.HasIndex(r => r.Code).IsUnique();

        // 字段约束
        builder.Property(r => r.Name).HasMaxLength(50).IsRequired();
        builder.Property(r => r.Code).HasMaxLength(50).IsRequired();
        builder.Property(r => r.Description).HasMaxLength(200);

        // 导航属性 — RolePermissions
        builder.HasMany(r => r.RolePermissions)
            .WithOne(rp => rp.Role)
            .HasForeignKey(rp => rp.RoleId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
