using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class FormulaConfig : IEntityTypeConfiguration<Formula>
{
    public void Configure(EntityTypeBuilder<Formula> builder)
    {
        builder.ToTable("Formula");

        builder.HasIndex(f => f.ColorId);
        builder.HasIndex(f => f.Status);

        // 软删除全局筛选
        builder.HasQueryFilter(f => !f.IsDeleted);

        builder.Property(f => f.OrderNo).HasMaxLength(50);
        builder.Property(f => f.Customer).HasMaxLength(100);
        builder.Property(f => f.Spec).HasMaxLength(200);
        builder.Property(f => f.Shade).HasMaxLength(100);
        builder.Property(f => f.LightSource).HasMaxLength(50);
        builder.Property(f => f.BatchCount).HasMaxLength(50);
        builder.Property(f => f.GreyFabric).HasMaxLength(100);
        builder.Property(f => f.Equipment).HasMaxLength(100);
        builder.Property(f => f.Speed).HasMaxLength(50);
        builder.Property(f => f.SemiContinuous).HasMaxLength(50);
        builder.Property(f => f.LevelingAgentTime).HasMaxLength(50);
        builder.Property(f => f.MotherAlkali).HasMaxLength(100);
        builder.Property(f => f.InsurancePowder).HasMaxLength(100);
        builder.Property(f => f.FluePowder).HasMaxLength(100);
        builder.Property(f => f.Catalyst).HasMaxLength(100);
        builder.Property(f => f.FixingAgentTime).HasMaxLength(50);
        builder.Property(f => f.AntiWrinkle).HasMaxLength(100);
        builder.Property(f => f.WhiteningAgent).HasMaxLength(100);
        builder.Property(f => f.SampleRemark).HasMaxLength(500);
        builder.Property(f => f.Rework).HasMaxLength(200);
        builder.Property(f => f.SampleApproval).HasMaxLength(200);

        // 关联色位
        builder.HasOne(f => f.Color)
            .WithMany()
            .HasForeignKey(f => f.ColorId)
            .OnDelete(DeleteBehavior.Restrict);

        // 染料明细
        builder.HasMany(f => f.Dyes)
            .WithOne(d => d.Formula)
            .HasForeignKey(d => d.FormulaId)
            .OnDelete(DeleteBehavior.Cascade);

        // 化助料明细
        builder.HasMany(f => f.Auxiliaries)
            .WithOne(a => a.Formula)
            .HasForeignKey(a => a.FormulaId)
            .OnDelete(DeleteBehavior.Cascade);

        // 工艺执行单（1:1）
        builder.HasOne(f => f.ExecutionSheet)
            .WithOne(e => e.Formula)
            .HasForeignKey<ProcessExecutionSheet>(e => e.FormulaId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
