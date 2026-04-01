using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class ContractConfig : IEntityTypeConfiguration<Contract>
{
    public void Configure(EntityTypeBuilder<Contract> builder)
    {
        builder.ToTable("Contract");
        builder.HasIndex(c => c.OrderNo).IsUnique()
            .HasFilter("`IsDeleted` = 0");
        builder.HasQueryFilter(c => !c.IsDeleted);

        builder.Property(c => c.CustomerOrderNo).HasMaxLength(50);
        builder.Property(c => c.OrderNo).HasMaxLength(50).IsRequired();
        builder.Property(c => c.CustomerName).HasMaxLength(100).IsRequired();
        builder.Property(c => c.OrderType).HasMaxLength(50);
        builder.Property(c => c.Saler).HasMaxLength(50);

        builder.Property(c => c.Spec).HasMaxLength(200);
        builder.Property(c => c.GreyFabricOrigin).HasMaxLength(100);
        builder.Property(c => c.GreyFabricWeight).HasMaxLength(50);
        builder.Property(c => c.FinishedWeight).HasMaxLength(50);
        builder.Property(c => c.GreyInputQty).HasMaxLength(50);
        builder.Property(c => c.FinishedPackageQty).HasMaxLength(50);

        builder.Property(c => c.SafetyStandard).HasMaxLength(200);
        builder.Property(c => c.DyeingProcess).HasMaxLength(200);
        builder.Property(c => c.FinishedWidth).HasMaxLength(50);
        builder.Property(c => c.ColorLightSource).HasMaxLength(50);

        builder.Property(c => c.BreakingStrength).HasMaxLength(50);
        builder.Property(c => c.TearStrength).HasMaxLength(50);
        builder.Property(c => c.WashFastness).HasMaxLength(50);
        builder.Property(c => c.Shrinkage).HasMaxLength(50);
        builder.Property(c => c.Rubbing).HasMaxLength(50);
        builder.Property(c => c.Drying).HasMaxLength(50);
        builder.Property(c => c.PHValue).HasMaxLength(50);
        builder.Property(c => c.EdgeDiff).HasMaxLength(50);

        builder.Property(c => c.PackageMethod).HasMaxLength(100);
        builder.Property(c => c.PaperTubeThickness).HasMaxLength(50);
        builder.Property(c => c.TubeInnerDiameter).HasMaxLength(50);
        builder.Property(c => c.PlasticFilm).HasMaxLength(100);
        builder.Property(c => c.PackageRollQty).HasMaxLength(50);

        builder.Property(c => c.MarkContent).HasMaxLength(500);
        builder.Property(c => c.MarkAttachment).HasMaxLength(500);
        builder.Property(c => c.LabelInfo).HasMaxLength(200);
        builder.Property(c => c.CutGrade).HasMaxLength(50);

        builder.Property(c => c.Remark).HasMaxLength(500);
        builder.Property(c => c.SalesApproveUser).HasMaxLength(50);
        builder.Property(c => c.ChiefApproveUser).HasMaxLength(50);
        builder.Property(c => c.ProductionApproveUser).HasMaxLength(50);

        builder.HasMany(c => c.Colors)
            .WithOne(cc => cc.Contract)
            .HasForeignKey(cc => cc.ContractId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
