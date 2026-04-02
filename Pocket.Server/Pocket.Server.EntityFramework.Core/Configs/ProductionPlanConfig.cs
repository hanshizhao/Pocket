using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class ProductionPlanConfig : IEntityTypeConfiguration<ProductionPlan>
{
    public void Configure(EntityTypeBuilder<ProductionPlan> builder)
    {
        builder.ToTable("ProductionPlan");

        builder.HasQueryFilter(p => !p.IsDeleted);

        builder.HasIndex(p => p.PlanDate);
        builder.HasIndex(p => new { p.ContractId, p.ColorId });

        builder.Property(p => p.CustomerName).HasMaxLength(100);
        builder.Property(p => p.OrderNo).HasMaxLength(50);
        builder.Property(p => p.Spec).HasMaxLength(200);
        builder.Property(p => p.ColorName).HasMaxLength(100);
        builder.Property(p => p.Remark).HasMaxLength(500);
        builder.Property(p => p.DemandQty).HasPrecision(18, 4);
        builder.Property(p => p.InputQty).HasPrecision(18, 4);

        builder.HasOne(p => p.Contract)
            .WithMany()
            .HasForeignKey(p => p.ContractId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(p => p.Color)
            .WithMany()
            .HasForeignKey(p => p.ColorId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
