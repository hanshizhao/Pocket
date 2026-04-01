using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class ProcessMappingConfig : IEntityTypeConfiguration<ProcessMapping>
{
    public void Configure(EntityTypeBuilder<ProcessMapping> builder)
    {
        builder.ToTable("ProcessMapping");
        builder.HasKey(m => new { m.ProcessGroupId, m.ProcessNodeId });
    }
}
