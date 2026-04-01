using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

/// <summary>
/// OfferItem 实体 Fluent API 配置
/// </summary>
public class OfferItemConfig : IEntityTypeConfiguration<OfferItem>
{
    public void Configure(EntityTypeBuilder<OfferItem> builder)
    {
        builder.ToTable("OfferItem");

        // OfferId 索引
        builder.HasIndex(i => i.OfferId);

        // 字段约束
        builder.Property(i => i.ColorName).HasMaxLength(100);
        builder.Property(i => i.ColorSpec).HasMaxLength(200);
        builder.Property(i => i.ColorQuantity).HasMaxLength(50);
        builder.Property(i => i.ColorExample).HasMaxLength(200);
        builder.Property(i => i.LabPrice).HasPrecision(18, 2);
        builder.Property(i => i.SalerPrice).HasPrecision(18, 2);
    }
}
