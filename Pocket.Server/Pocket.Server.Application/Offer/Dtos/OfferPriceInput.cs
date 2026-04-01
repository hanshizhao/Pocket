namespace Pocket.Server.Application.Offer.Dtos;

public class OfferPriceInput
{
    public long OfferId { get; set; }

    public List<OfferItemPriceInput> Items { get; set; } = [];
}

public class OfferItemPriceInput
{
    public long ItemId { get; set; }

    public decimal Price { get; set; }
}
