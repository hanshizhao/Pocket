using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class MaterialConsumptionConfig : IEntityTypeConfiguration<MaterialConsumption>
{
    public void Configure(EntityTypeBuilder<MaterialConsumption> builder)
    {
        builder.ToTable("MaterialConsumption");

        builder.HasIndex(e => e.ColorId);

        builder.Property(e => e.MaterialPrice).HasPrecision(18, 2);
        builder.Property(e => e.ConsumedQty).HasPrecision(18, 2);
        builder.Property(e => e.OperatorName).HasMaxLength(50);

        // 全局查询过滤器：排除已软删除的记录
        builder.HasQueryFilter(e => !e.IsDeleted);

        // 导航属性
        builder.HasOne(e => e.Color)
            .WithMany()
            .HasForeignKey(e => e.ColorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(e => e.Material)
            .WithMany()
            .HasForeignKey(e => e.MaterialId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
