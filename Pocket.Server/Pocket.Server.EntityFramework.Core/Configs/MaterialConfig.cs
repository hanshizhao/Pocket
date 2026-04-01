using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class MaterialConfig : IEntityTypeConfiguration<Material>
{
    public void Configure(EntityTypeBuilder<Material> builder)
    {
        builder.ToTable("Material");
        builder.HasIndex(m => m.Code).IsUnique();
        builder.HasQueryFilter(m => !m.IsDeleted);
        builder.Property(m => m.Code).HasMaxLength(50).IsRequired();
        builder.Property(m => m.Name).HasMaxLength(100).IsRequired();
        builder.Property(m => m.Origin).HasMaxLength(100);
        builder.Property(m => m.Brand).HasMaxLength(100);
        builder.Property(m => m.Unit).HasMaxLength(20);
        builder.Property(m => m.UnitPrice).HasPrecision(18, 2);
        builder.Property(m => m.Remark).HasMaxLength(500);
    }
}
