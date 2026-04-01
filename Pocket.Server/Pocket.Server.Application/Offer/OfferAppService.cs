using Pocket.Server.Application.Offer.Dtos;
using Pocket.Server.Application.Offer.Services;
using Pocket.Server.Core.Models;
using System.Security.Claims;

namespace Pocket.Server.Application.Offer;

/// <summary>
/// 报价单管理 API 服务
/// </summary>
public class OfferAppService : IDynamicApiController
{
    private readonly IOfferService _offerService;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public OfferAppService(IOfferService offerService, IHttpContextAccessor httpContextAccessor)
    {
        _offerService = offerService;
        _httpContextAccessor = httpContextAccessor;
    }

    [Authorize]
    public PageOutput<OfferOutput> GetList([FromQuery] OfferQueryInput input)
    {
        return _offerService.GetList(input);
    }

    [Authorize]
    public OfferOutput GetById([FromQuery] long id)
    {
        return _offerService.GetById(id);
    }

    [Authorize]
    [HttpPost("post")]
    public long Post(OfferCreateInput input)
    {
        return _offerService.Create(input);
    }

    [Authorize]
    [HttpPut("lab-price")]
    public void LabPrice(OfferPriceInput input)
    {
        var (userId, userName) = GetCurrentUser();
        _offerService.LabPrice(input, userId, userName);
    }

    [Authorize]
    [HttpPut("saler-price")]
    public void SalerPrice(OfferPriceInput input)
    {
        var (userId, userName) = GetCurrentUser();
        _offerService.SalerPrice(input, userId, userName);
    }

    [Authorize]
    [HttpPut("tech-review")]
    public void TechReview(OfferReviewInput input)
    {
        var (userId, userName) = GetCurrentUser();
        _offerService.TechReview(input, userId, userName);
    }

    [Authorize]
    [HttpPut("saler-review")]
    public void SalerReview(OfferReviewInput input)
    {
        var (userId, userName) = GetCurrentUser();
        _offerService.SalerReview(input, userId, userName);
    }

    [Authorize]
    [HttpPut("boss-review")]
    public void BossReview(OfferReviewInput input)
    {
        var (userId, userName) = GetCurrentUser();
        _offerService.BossReview(input, userId, userName);
    }

    private (long userId, string userName) GetCurrentUser()
    {
        var user = _httpContextAccessor.HttpContext?.User;
        var userIdClaim = user?.FindFirst("UserId");
        var userNameClaim = user?.FindFirst(ClaimTypes.Name) ?? user?.FindFirst("UserName");

        if (userIdClaim == null || !long.TryParse(userIdClaim.Value, out var userId))
            throw Oops.Oh("无法获取当前用户信息");

        return (userId, userNameClaim?.Value ?? "");
    }
}
