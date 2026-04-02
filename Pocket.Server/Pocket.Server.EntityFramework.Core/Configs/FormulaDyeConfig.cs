using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class FormulaDyeConfig : IEntityTypeConfiguration<FormulaDye>
{
    public void Configure(EntityTypeBuilder<FormulaDye> builder)
    {
        builder.ToTable("FormulaDye");

        builder.HasIndex(d => d.FormulaId);
        builder.HasIndex(d => d.MaterialId);

        builder.Property(d => d.Usage).HasPrecision(18, 4);
        builder.Property(d => d.Concentration).HasPrecision(18, 4);
        builder.Property(d => d.OriginalConc).HasPrecision(18, 4);

        // 染料物料
        builder.HasOne(d => d.Material)
            .WithMany()
            .HasForeignKey(d => d.MaterialId)
            .OnDelete(DeleteBehavior.Restrict);

        // 修正记录
        builder.HasMany(d => d.Corrections)
            .WithOne(c => c.FormulaDye)
            .HasForeignKey(c => c.FormulaDyeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
