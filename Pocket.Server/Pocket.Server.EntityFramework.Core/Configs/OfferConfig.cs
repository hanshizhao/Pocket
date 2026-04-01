using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

/// <summary>
/// Offer 实体 Fluent API 配置
/// </summary>
public class OfferConfig : IEntityTypeConfiguration<Offer>
{
    public void Configure(EntityTypeBuilder<Offer> builder)
    {
        builder.ToTable("Offer");

        // 订单编号唯一索引
        builder.HasIndex(o => o.OrderNo).IsUnique();

        // 软删除全局筛选
        builder.HasQueryFilter(o => !o.IsDeleted);

        // 字段约束
        builder.Property(o => o.OrderNo).HasMaxLength(50).IsRequired();
        builder.Property(o => o.CustomerName).HasMaxLength(100).IsRequired();
        builder.Property(o => o.Breadth).HasMaxLength(50);
        builder.Property(o => o.LightSource).HasMaxLength(50);
        builder.Property(o => o.Remark).HasMaxLength(500);
        builder.Property(o => o.LabPriceUser).HasMaxLength(50);
        builder.Property(o => o.SalerPriceUser).HasMaxLength(50);
        builder.Property(o => o.TechReviewUser).HasMaxLength(50);
        builder.Property(o => o.SalerReviewUser).HasMaxLength(50);
        builder.Property(o => o.BossReviewUser).HasMaxLength(50);

        // 导航属性 — Items（级联删除）
        builder.HasMany(o => o.Items)
            .WithOne(i => i.Offer)
            .HasForeignKey(i => i.OfferId)
            .OnDelete(DeleteBehavior.Cascade);

        // 导航属性 — Comments（级联删除）
        builder.HasMany(o => o.Comments)
            .WithOne(c => c.Offer)
            .HasForeignKey(c => c.OfferId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
