using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class WarehouseEntryConfig : IEntityTypeConfiguration<WarehouseEntry>
{
    public void Configure(EntityTypeBuilder<WarehouseEntry> builder)
    {
        builder.ToTable("WarehouseEntry");

        // ContractId + ColorId 复合索引
        builder.HasIndex(e => new { e.ContractId, e.ColorId });

        // EntryDate 索引
        builder.HasIndex(e => e.EntryDate);

        builder.Property(e => e.OrderNo).HasMaxLength(50);
        builder.Property(e => e.ColorName).HasMaxLength(100);
        builder.Property(e => e.RollFirstGrade).HasPrecision(18, 2);
        builder.Property(e => e.RollCount).HasPrecision(18, 2);
        builder.Property(e => e.GradedProduct).HasPrecision(18, 2);
        builder.Property(e => e.SeparateFabric).HasPrecision(18, 2);
        builder.Property(e => e.InternalTransfer).HasPrecision(18, 2);
        builder.Property(e => e.MillDowngrade).HasPrecision(18, 2);
        builder.Property(e => e.EdgeFabric).HasPrecision(18, 2);
        builder.Property(e => e.PendingRedye).HasPrecision(18, 2);
        builder.Property(e => e.Rework).HasMaxLength(200);
        builder.Property(e => e.RedyeReason).HasMaxLength(200);
        builder.Property(e => e.GradeReason).HasMaxLength(200);
        builder.Property(e => e.OperatorName).HasMaxLength(50);

        // 导航属性
        builder.HasOne(e => e.Contract)
            .WithMany()
            .HasForeignKey(e => e.ContractId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(e => e.Color)
            .WithMany()
            .HasForeignKey(e => e.ColorId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
