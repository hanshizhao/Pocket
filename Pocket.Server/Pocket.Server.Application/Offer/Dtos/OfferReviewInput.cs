namespace Pocket.Server.Application.Offer.Dtos;

public class OfferReviewInput
{
    public long OfferId { get; set; }

    public bool Approved { get; set; }

    public string Comment { get; set; }
}
