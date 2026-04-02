using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class WeighingRecordConfig : IEntityTypeConfiguration<WeighingRecord>
{
    public void Configure(EntityTypeBuilder<WeighingRecord> builder)
    {
        builder.ToTable("WeighingRecord");

        builder.HasIndex(r => r.DocumentNo).IsUnique();
        builder.HasIndex(r => r.FormulaId);

        builder.Property(r => r.DocumentNo).HasMaxLength(50);
        builder.Property(r => r.OperatorName).HasMaxLength(100);
        builder.Property(r => r.DisplayQty).HasPrecision(18, 4);
        builder.Property(r => r.ActualQty).HasPrecision(18, 4);

        builder.HasOne(r => r.Formula)
            .WithMany()
            .HasForeignKey(r => r.FormulaId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(r => r.Color)
            .WithMany()
            .HasForeignKey(r => r.ColorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(r => r.Details)
            .WithOne(d => d.Record)
            .HasForeignKey(d => d.DocumentNo)
            .HasPrincipalKey(r => r.DocumentNo)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
