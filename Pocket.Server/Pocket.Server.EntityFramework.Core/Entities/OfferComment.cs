using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 报价退审/评论记录实体
/// </summary>
public class OfferComment : BaseEntity
{
    /// <summary>
    /// 所属报价单 ID
    /// </summary>
    public long OfferId { get; set; }

    /// <summary>
    /// 类型：0=技术退审，1=销售退审，2=总经理退审
    /// </summary>
    public int Type { get; set; }

    /// <summary>
    /// 内容
    /// </summary>
    public string Content { get; set; }

    /// <summary>
    /// 操作人 ID
    /// </summary>
    public long? UserId { get; set; }

    /// <summary>
    /// 操作人姓名
    /// </summary>
    public string UserName { get; set; }

    /// <summary>
    /// 导航属性 — 所属报价单
    /// </summary>
    public Offer Offer { get; set; }
}
