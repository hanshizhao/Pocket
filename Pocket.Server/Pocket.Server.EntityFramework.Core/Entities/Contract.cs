using System;
using System.Collections.Generic;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

public class Contract : BaseEntity
{
    // 基本信息
    public string CustomerOrderNo { get; set; }
    public string OrderNo { get; set; }
    public string CustomerName { get; set; }
    public DateTime? DeliveryDate { get; set; }
    public string OrderType { get; set; }
    public string Saler { get; set; }

    // 规格信息
    public string Spec { get; set; }
    public string GreyFabricOrigin { get; set; }
    public string GreyFabricWeight { get; set; }
    public string FinishedWeight { get; set; }
    public string GreyInputQty { get; set; }
    public string FinishedPackageQty { get; set; }

    // 工艺质量
    public string SafetyStandard { get; set; }
    public string DyeingProcess { get; set; }
    public string FinishedWidth { get; set; }
    public string ColorLightSource { get; set; }

    // 物理指标
    public string BreakingStrength { get; set; }
    public string TearStrength { get; set; }
    public string WashFastness { get; set; }
    public string Shrinkage { get; set; }
    public string Rubbing { get; set; }
    public string Drying { get; set; }
    public string PHValue { get; set; }
    public string EdgeDiff { get; set; }

    // 包装信息
    public string PackageMethod { get; set; }
    public string PaperTubeThickness { get; set; }
    public string TubeInnerDiameter { get; set; }
    public string PlasticFilm { get; set; }
    public string PackageRollQty { get; set; }

    // 唛头标签
    public string MarkContent { get; set; }
    public string MarkAttachment { get; set; }
    public string LabelInfo { get; set; }
    public string CutGrade { get; set; }

    public string Remark { get; set; }

    // 状态：0=未审核，1=销售已审核，2=总工已审核，3=生产已审核
    public int Status { get; set; } = 0;

    // 销售审核
    public long? SalesApproveUserId { get; set; }
    public string SalesApproveUser { get; set; }
    public DateTimeOffset? SalesApproveTime { get; set; }

    // 总工审核
    public long? ChiefApproveUserId { get; set; }
    public string ChiefApproveUser { get; set; }
    public DateTimeOffset? ChiefApproveTime { get; set; }

    // 生产审核
    public long? ProductionApproveUserId { get; set; }
    public string ProductionApproveUser { get; set; }
    public DateTimeOffset? ProductionApproveTime { get; set; }

    public List<ContractColor> Colors { get; set; }
    public bool IsDeleted { get; set; }
}
