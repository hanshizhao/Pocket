using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

/// <summary>
/// Permission 实体 Fluent API 配置
/// </summary>
public class PermissionConfig : IEntityTypeConfiguration<Permission>
{
    public void Configure(EntityTypeBuilder<Permission> builder)
    {
        builder.ToTable("Permission");

        // 权限编码唯一索引
        builder.HasIndex(p => p.Code).IsUnique();

        // 自引用关系 — 父级/子级
        builder.HasOne(p => p.Parent)
            .WithMany(p => p.Children)
            .HasForeignKey(p => p.ParentId)
            .OnDelete(DeleteBehavior.Restrict);

        // 字段约束
        builder.Property(p => p.Name).HasMaxLength(50).IsRequired();
        builder.Property(p => p.Code).HasMaxLength(100).IsRequired();
        builder.Property(p => p.Path).HasMaxLength(200);
        builder.Property(p => p.Icon).HasMaxLength(100);
    }
}
