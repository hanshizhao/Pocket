using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 报价明细实体
/// </summary>
public class OfferItem : BaseEntity
{
    /// <summary>
    /// 所属报价单 ID
    /// </summary>
    public long OfferId { get; set; }

    /// <summary>
    /// 色名
    /// </summary>
    public string ColorName { get; set; }

    /// <summary>
    /// 色样规格
    /// </summary>
    public string ColorSpec { get; set; }

    /// <summary>
    /// 要货数量
    /// </summary>
    public string ColorQuantity { get; set; }

    /// <summary>
    /// 色样
    /// </summary>
    public string ColorExample { get; set; }

    /// <summary>
    /// 化验室报价
    /// </summary>
    public decimal? LabPrice { get; set; }

    /// <summary>
    /// 销售报价
    /// </summary>
    public decimal? SalerPrice { get; set; }

    /// <summary>
    /// 导航属性 — 所属报价单
    /// </summary>
    public Offer Offer { get; set; }
}
