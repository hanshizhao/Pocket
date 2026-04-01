using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class ProcessNodeConfig : IEntityTypeConfiguration<ProcessNode>
{
    public void Configure(EntityTypeBuilder<ProcessNode> builder)
    {
        builder.ToTable("ProcessNode");
        builder.HasIndex(p => p.Code).IsUnique();
        builder.Property(p => p.Code).HasMaxLength(50).IsRequired();
        builder.Property(p => p.Name).HasMaxLength(100).IsRequired();
        builder.Property(p => p.Remark).HasMaxLength(500);
        builder.HasMany(p => p.ProcessMappings)
            .WithOne(m => m.ProcessNode)
            .HasForeignKey(m => m.ProcessNodeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(p => p.NodeEquipments)
            .WithOne(ne => ne.ProcessNode)
            .HasForeignKey(ne => ne.ProcessNodeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
