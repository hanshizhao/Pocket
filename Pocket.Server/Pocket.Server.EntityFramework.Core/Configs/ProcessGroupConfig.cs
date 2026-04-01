using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class ProcessGroupConfig : IEntityTypeConfiguration<ProcessGroup>
{
    public void Configure(EntityTypeBuilder<ProcessGroup> builder)
    {
        builder.ToTable("ProcessGroup");
        builder.HasIndex(p => p.Code).IsUnique();
        builder.Property(p => p.Code).HasMaxLength(50).IsRequired();
        builder.Property(p => p.Name).HasMaxLength(100).IsRequired();
        builder.Property(p => p.Remark).HasMaxLength(500);
        builder.HasMany(p => p.ProcessMappings)
            .WithOne(m => m.ProcessGroup)
            .HasForeignKey(m => m.ProcessGroupId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
