using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class FormulaCorrectionConfig : IEntityTypeConfiguration<FormulaCorrection>
{
    public void Configure(EntityTypeBuilder<FormulaCorrection> builder)
    {
        builder.ToTable("FormulaCorrection");

        builder.HasIndex(c => c.FormulaDyeId);

        builder.Property(c => c.Coefficient).HasPrecision(18, 4);
        builder.Property(c => c.CorrectedConc).HasPrecision(18, 4);
        builder.Property(c => c.Status).HasMaxLength(50);

        // 替换物料
        builder.HasOne(c => c.Material)
            .WithMany()
            .HasForeignKey(c => c.MaterialId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
