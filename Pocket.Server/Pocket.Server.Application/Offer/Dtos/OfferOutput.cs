namespace Pocket.Server.Application.Offer.Dtos;

public class OfferOutput
{
    public long Id { get; set; }

    public string OrderNo { get; set; }

    public string CustomerName { get; set; }

    public string Breadth { get; set; }

    public string LightSource { get; set; }

    public string Remark { get; set; }

    public int Status { get; set; }

    public string StatusText { get; set; }

    public long? LabPriceUserId { get; set; }

    public string LabPriceUser { get; set; }

    public DateTime? LabPriceTime { get; set; }

    public long? SalerPriceUserId { get; set; }

    public string SalerPriceUser { get; set; }

    public DateTime? SalerPriceTime { get; set; }

    public long? TechReviewUserId { get; set; }

    public string TechReviewUser { get; set; }

    public DateTime? TechReviewTime { get; set; }

    public long? SalerReviewUserId { get; set; }

    public string SalerReviewUser { get; set; }

    public DateTime? SalerReviewTime { get; set; }

    public long? BossReviewUserId { get; set; }

    public string BossReviewUser { get; set; }

    public DateTime? BossReviewTime { get; set; }

    public DateTime CreatedTime { get; set; }

    public List<OfferItemOutput> Items { get; set; } = [];

    public List<OfferCommentOutput> Comments { get; set; } = [];
}

public class OfferItemOutput
{
    public long Id { get; set; }

    public long OfferId { get; set; }

    public string ColorName { get; set; }

    public string ColorSpec { get; set; }

    public string ColorQuantity { get; set; }

    public string ColorExample { get; set; }

    public decimal? LabPrice { get; set; }

    public decimal? SalerPrice { get; set; }
}

public class OfferCommentOutput
{
    public long Id { get; set; }

    public int Type { get; set; }

    public string TypeText { get; set; }

    public string Content { get; set; }

    public long? UserId { get; set; }

    public string UserName { get; set; }

    public DateTime CreatedTime { get; set; }
}
