using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class ProcessExecutionSheetConfig : IEntityTypeConfiguration<ProcessExecutionSheet>
{
    public void Configure(EntityTypeBuilder<ProcessExecutionSheet> builder)
    {
        builder.ToTable("ProcessExecutionSheet");

        // 一个处方只能有一张工艺执行单
        builder.HasIndex(e => e.FormulaId).IsUnique();

        builder.Property(e => e.VacuumTemp).HasMaxLength(50);
        builder.Property(e => e.PHValue).HasMaxLength(50);
        builder.Property(e => e.MaterialQty).HasPrecision(18, 4);
        builder.Property(e => e.CombinedQty).HasPrecision(18, 4);
        builder.Property(e => e.LiquidQty).HasPrecision(18, 4);
        builder.Property(e => e.PostTreat1).HasMaxLength(200);
        builder.Property(e => e.PostTreat2).HasMaxLength(200);
        builder.Property(e => e.PostTreat3).HasMaxLength(200);
        builder.Property(e => e.EmptyMethod).HasMaxLength(100);
        builder.Property(e => e.Level).HasMaxLength(50);
        builder.Property(e => e.WaterPressure).HasMaxLength(50);
        builder.Property(e => e.OperatorName).HasMaxLength(50);
    }
}
