using Pocket.Server.Application.Consumption.Dtos;
using Pocket.Server.Application.Consumption.Services;
using System.Security.Claims;

namespace Pocket.Server.Application.Consumption;

/// <summary>
/// 物料消耗 API 服务
/// </summary>
public class ConsumptionAppService : IDynamicApiController
{
    private readonly IConsumptionService _consumptionService;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public ConsumptionAppService(IConsumptionService consumptionService, IHttpContextAccessor httpContextAccessor)
    {
        _consumptionService = consumptionService;
        _httpContextAccessor = httpContextAccessor;
    }

    [Authorize]
    [HttpPost("post")]
    public void Post(ConsumptionInput input)
    {
        var userName = GetCurrentUser();
        _consumptionService.Create(input, userName);
    }

    [Authorize]
    [HttpPut("put")]
    public void Put([FromQuery] long id, ConsumptionUpdateInput input)
    {
        var userName = GetCurrentUser();
        _consumptionService.Update(id, input, userName);
    }

    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _consumptionService.Delete(id);
    }

    [Authorize]
    [HttpGet("list")]
    public Core.Models.PageOutput<ConsumptionOutput> GetList([FromQuery] long? colorId, [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 20)
    {
        return _consumptionService.GetList(colorId, pageNumber, pageSize);
    }

    [Authorize]
    [HttpGet("cost-detail")]
    public CostDetailOutput GetCostDetail([FromQuery] long colorId)
    {
        return _consumptionService.GetCostDetail(colorId);
    }

    [Authorize]
    [HttpPost("recalculate")]
    public void Recalculate([FromQuery] long colorId)
    {
        _consumptionService.RecalculateCost(colorId);
    }

    private string GetCurrentUser()
    {
        var user = _httpContextAccessor.HttpContext?.User;
        var userNameClaim = user?.FindFirst(ClaimTypes.Name) ?? user?.FindFirst("UserName");

        if (userNameClaim == null)
            throw Oops.Oh("无法获取当前用户信息");

        return userNameClaim.Value;
    }
}
