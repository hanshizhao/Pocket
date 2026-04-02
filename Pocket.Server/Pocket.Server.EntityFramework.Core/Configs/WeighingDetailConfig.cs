using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class WeighingDetailConfig : IEntityTypeConfiguration<WeighingDetail>
{
    public void Configure(EntityTypeBuilder<WeighingDetail> builder)
    {
        builder.ToTable("WeighingDetail");

        builder.HasIndex(d => d.DocumentNo);

        builder.Property(d => d.DocumentNo).HasMaxLength(50);
        builder.Property(d => d.Concentration).HasPrecision(18, 4);
        builder.Property(d => d.PlannedQty).HasPrecision(18, 4);
        builder.Property(d => d.ActualQty).HasPrecision(18, 4);

        builder.HasOne(d => d.Material)
            .WithMany()
            .HasForeignKey(d => d.MaterialId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
