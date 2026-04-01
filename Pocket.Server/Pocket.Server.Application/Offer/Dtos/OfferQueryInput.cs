namespace Pocket.Server.Application.Offer.Dtos;

public class OfferQueryInput
{
    public int PageNumber { get; set; } = 1;

    public int PageSize { get; set; } = 20;

    public int? Status { get; set; }

    public string Keyword { get; set; }
}
