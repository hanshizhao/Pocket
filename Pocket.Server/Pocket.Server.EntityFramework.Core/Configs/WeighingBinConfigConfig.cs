using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class WeighingBinConfigConfig : IEntityTypeConfiguration<WeighingBinConfig>
{
    public void Configure(EntityTypeBuilder<WeighingBinConfig> builder)
    {
        builder.ToTable("WeighingBinConfig");
        builder.HasIndex(w => w.BinNumber).IsUnique();
        builder.Property(w => w.Name).HasMaxLength(100).IsRequired();
    }
}
