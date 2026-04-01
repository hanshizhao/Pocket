using System;
using System.Collections.Generic;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 报价单实体
/// </summary>
public class Offer : BaseEntity
{
    /// <summary>
    /// 订单编号（唯一）
    /// </summary>
    public string OrderNo { get; set; }

    /// <summary>
    /// 客户名称
    /// </summary>
    public string CustomerName { get; set; }

    /// <summary>
    /// 幅宽
    /// </summary>
    public string Breadth { get; set; }

    /// <summary>
    /// 对色光源
    /// </summary>
    public string LightSource { get; set; }

    /// <summary>
    /// 备注
    /// </summary>
    public string Remark { get; set; }

    /// <summary>
    /// 状态：0=待化验室报价，1=待销售报价，2=待技术审核，3=待销售审核，4=待总经理审核，5=已完成
    /// </summary>
    public int Status { get; set; } = 0;

    /// <summary>
    /// 化验室报价人 ID
    /// </summary>
    public long? LabPriceUserId { get; set; }

    /// <summary>
    /// 化验室报价人
    /// </summary>
    public string LabPriceUser { get; set; }

    /// <summary>
    /// 化验室报价时间
    /// </summary>
    public DateTimeOffset? LabPriceTime { get; set; }

    /// <summary>
    /// 销售报价人 ID
    /// </summary>
    public long? SalerPriceUserId { get; set; }

    /// <summary>
    /// 销售报价人
    /// </summary>
    public string SalerPriceUser { get; set; }

    /// <summary>
    /// 销售报价时间
    /// </summary>
    public DateTimeOffset? SalerPriceTime { get; set; }

    /// <summary>
    /// 技术审核人 ID
    /// </summary>
    public long? TechReviewUserId { get; set; }

    /// <summary>
    /// 技术审核人
    /// </summary>
    public string TechReviewUser { get; set; }

    /// <summary>
    /// 技术审核时间
    /// </summary>
    public DateTimeOffset? TechReviewTime { get; set; }

    /// <summary>
    /// 销售审核人 ID
    /// </summary>
    public long? SalerReviewUserId { get; set; }

    /// <summary>
    /// 销售审核人
    /// </summary>
    public string SalerReviewUser { get; set; }

    /// <summary>
    /// 销售审核时间
    /// </summary>
    public DateTimeOffset? SalerReviewTime { get; set; }

    /// <summary>
    /// 总经理审核人 ID
    /// </summary>
    public long? BossReviewUserId { get; set; }

    /// <summary>
    /// 总经理审核人
    /// </summary>
    public string BossReviewUser { get; set; }

    /// <summary>
    /// 总经理审核时间
    /// </summary>
    public DateTimeOffset? BossReviewTime { get; set; }

    /// <summary>
    /// 导航属性 — 报价明细
    /// </summary>
    public List<OfferItem> Items { get; set; }

    /// <summary>
    /// 导航属性 — 退审/评论记录
    /// </summary>
    public List<OfferComment> Comments { get; set; }

    /// <summary>
    /// 软删除标记
    /// </summary>
    public bool IsDeleted { get; set; }
}
