using System;
using System.Collections.Generic;

namespace Pocket.Server.Application.Contract.Dtos;

public class ContractInput
{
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

    public List<ContractColorInput> Colors { get; set; } = [];
}

public class ContractColorInput
{
    public string Name { get; set; }
    public string Assessment { get; set; }
    public string DemandQty { get; set; }
    public string InputQty { get; set; }
    public decimal? PreQuotePrice { get; set; }
    public decimal? OrderPrice { get; set; }
}
