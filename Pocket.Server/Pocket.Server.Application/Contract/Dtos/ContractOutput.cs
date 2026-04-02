using System;
using System.Collections.Generic;

namespace Pocket.Server.Application.Contract.Dtos;

public class ContractOutput
{
    public long Id { get; set; }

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

    public int Status { get; set; }
    public string StatusText { get; set; }

    // 审核信息
    public long? SalesApproveUserId { get; set; }
    public string SalesApproveUser { get; set; }
    public DateTime? SalesApproveTime { get; set; }

    public long? ChiefApproveUserId { get; set; }
    public string ChiefApproveUser { get; set; }
    public DateTime? ChiefApproveTime { get; set; }

    public long? ProductionApproveUserId { get; set; }
    public string ProductionApproveUser { get; set; }
    public DateTime? ProductionApproveTime { get; set; }

    public DateTime CreatedTime { get; set; }

    public List<ContractColorOutput> Colors { get; set; } = [];
}

public class ContractColorOutput
{
    public long Id { get; set; }
    public long ContractId { get; set; }
    public string Name { get; set; }
    public string Assessment { get; set; }
    public string DemandQty { get; set; }
    public string InputQty { get; set; }
    public decimal? PreQuotePrice { get; set; }
    public decimal? OrderPrice { get; set; }

    // P5 质量成本字段
    public decimal CumulativeTotal { get; set; }
    public decimal CumulativeFirstGrade { get; set; }
    public decimal Cost { get; set; }
    public decimal? OtherCost { get; set; }
    public string CompletionStatus { get; set; }
}
