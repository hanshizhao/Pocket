using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

/// <summary>
/// User 实体 Fluent API 配置
/// </summary>
public class UserConfig : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("User");

        // 用户名唯一索引
        builder.HasIndex(u => u.Username).IsUnique();

        // 外键 — Role
        builder.HasOne(u => u.Role)
            .WithMany()
            .HasForeignKey(u => u.RoleId)
            .OnDelete(DeleteBehavior.Restrict);

        // 字段约束
        builder.Property(u => u.Username).HasMaxLength(50).IsRequired();
        builder.Property(u => u.Password).HasMaxLength(200).IsRequired();
        builder.Property(u => u.RealName).HasMaxLength(50);
        builder.Property(u => u.Phone).HasMaxLength(20);
        builder.Property(u => u.Department).HasMaxLength(100);
    }
}
