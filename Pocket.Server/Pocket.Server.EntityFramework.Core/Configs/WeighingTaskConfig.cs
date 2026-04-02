using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class WeighingTaskConfig : IEntityTypeConfiguration<WeighingTask>
{
    public void Configure(EntityTypeBuilder<WeighingTask> builder)
    {
        builder.ToTable("WeighingTask");

        builder.HasIndex(t => t.WorkId).IsUnique();
        builder.HasIndex(t => t.ColorId);

        builder.Property(t => t.WorkId).HasMaxLength(50);
        builder.Property(t => t.OrderNo).HasMaxLength(50);
        builder.Property(t => t.ColorName).HasMaxLength(100);
        builder.Property(t => t.EquipmentName).HasMaxLength(100);
        builder.Property(t => t.OperatorName).HasMaxLength(100);
        builder.Property(t => t.PlanQty).HasPrecision(18, 4);

        builder.HasOne(t => t.Color)
            .WithMany()
            .HasForeignKey(t => t.ColorId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
