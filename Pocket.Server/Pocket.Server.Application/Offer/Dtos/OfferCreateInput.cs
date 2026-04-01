namespace Pocket.Server.Application.Offer.Dtos;

public class OfferCreateInput
{
    public string OrderNo { get; set; }

    public string CustomerName { get; set; }

    public string Breadth { get; set; }

    public string LightSource { get; set; }

    public string Remark { get; set; }

    public List<OfferItemInput> Items { get; set; } = [];
}

public class OfferItemInput
{
    public string ColorName { get; set; }

    public string ColorSpec { get; set; }

    public string ColorQuantity { get; set; }

    public string ColorExample { get; set; }
}
