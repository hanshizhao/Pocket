using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class ProcessNodeEquipmentConfig : IEntityTypeConfiguration<ProcessNodeEquipment>
{
    public void Configure(EntityTypeBuilder<ProcessNodeEquipment> builder)
    {
        builder.ToTable("ProcessNodeEquipment");
        builder.HasKey(ne => new { ne.ProcessNodeId, ne.EquipmentId });
        builder.HasOne(ne => ne.Equipment)
            .WithMany()
            .HasForeignKey(ne => ne.EquipmentId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
