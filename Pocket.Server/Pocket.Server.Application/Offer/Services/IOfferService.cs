using Pocket.Server.Application.Offer.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Offer.Services;

public interface IOfferService
{
    long Create(OfferCreateInput input);
    void LabPrice(OfferPriceInput input, long userId, string userName);
    void SalerPrice(OfferPriceInput input, long userId, string userName);
    void TechReview(OfferReviewInput input, long userId, string userName);
    void SalerReview(OfferReviewInput input, long userId, string userName);
    void BossReview(OfferReviewInput input, long userId, string userName);
    PageOutput<OfferOutput> GetList(OfferQueryInput input);
    OfferOutput GetById(long id);
}
