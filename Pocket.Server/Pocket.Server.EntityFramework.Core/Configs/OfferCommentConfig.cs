using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

/// <summary>
/// OfferComment 实体 Fluent API 配置
/// </summary>
public class OfferCommentConfig : IEntityTypeConfiguration<OfferComment>
{
    public void Configure(EntityTypeBuilder<OfferComment> builder)
    {
        builder.ToTable("OfferComment");

        // OfferId 索引
        builder.HasIndex(c => c.OfferId);

        // 字段约束
        builder.Property(c => c.Content).HasMaxLength(1000);
        builder.Property(c => c.UserName).HasMaxLength(50);
    }
}
