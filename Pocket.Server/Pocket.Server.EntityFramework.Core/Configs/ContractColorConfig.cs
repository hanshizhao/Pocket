using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class ContractColorConfig : IEntityTypeConfiguration<ContractColor>
{
    public void Configure(EntityTypeBuilder<ContractColor> builder)
    {
        builder.ToTable("ContractColor");
        builder.HasIndex(cc => cc.ContractId);
        builder.Property(cc => cc.Name).HasMaxLength(100);
        builder.Property(cc => cc.Assessment).HasMaxLength(200);
        builder.Property(cc => cc.DemandQty).HasMaxLength(50);
        builder.Property(cc => cc.InputQty).HasMaxLength(50);
        builder.Property(cc => cc.PreQuotePrice).HasPrecision(18, 2);
        builder.Property(cc => cc.OrderPrice).HasPrecision(18, 2);
        builder.Property(cc => cc.AccumulatedInput).HasMaxLength(50);
        builder.Property(cc => cc.FirstGradeRate).HasMaxLength(50);
        builder.Property(cc => cc.SchedulingStatus).HasMaxLength(20);
    }
}
