using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class FormulaAuxiliaryConfig : IEntityTypeConfiguration<FormulaAuxiliary>
{
    public void Configure(EntityTypeBuilder<FormulaAuxiliary> builder)
    {
        builder.ToTable("FormulaAuxiliary");

        builder.HasIndex(a => a.FormulaId);

        builder.Property(a => a.Usage).HasPrecision(18, 4);

        // 化助料物料
        builder.HasOne(a => a.Material)
            .WithMany()
            .HasForeignKey(a => a.MaterialId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
