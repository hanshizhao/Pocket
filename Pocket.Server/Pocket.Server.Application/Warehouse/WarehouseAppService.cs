using Pocket.Server.Application.Warehouse.Dtos;
using Pocket.Server.Application.Warehouse.Services;
using Pocket.Server.Core.Models;
using System.Security.Claims;

namespace Pocket.Server.Application.Warehouse;

/// <summary>
/// 质检入库 API 服务
/// </summary>
public class WarehouseAppService : IDynamicApiController
{
    private readonly IWarehouseService _warehouseService;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public WarehouseAppService(IWarehouseService warehouseService, IHttpContextAccessor httpContextAccessor)
    {
        _warehouseService = warehouseService;
        _httpContextAccessor = httpContextAccessor;
    }

    [Authorize]
    [HttpPost("post")]
    public long Post(WarehouseEntryInput input)
    {
        var (_, userName) = GetCurrentUser();
        return _warehouseService.Create(input, userName);
    }

    [Authorize]
    [HttpPut("put")]
    public void Put([FromQuery] long id, WarehouseEntryInput input)
    {
        var (_, userName) = GetCurrentUser();
        _warehouseService.Update(id, input, userName);
    }

    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _warehouseService.Delete(id);
    }

    [Authorize]
    [HttpGet("list")]
    public PageOutput<WarehouseEntryOutput> GetList([FromQuery] WarehouseEntryQueryInput input)
    {
        return _warehouseService.GetList(input);
    }

    [Authorize]
    [HttpGet("get-by-id")]
    public WarehouseEntryOutput GetById([FromQuery] long id)
    {
        return _warehouseService.GetById(id);
    }

    [Authorize]
    [HttpGet("daily-report")]
    public List<DailyReportOutput> GetDailyReport([FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
    {
        return _warehouseService.GetDailyReport(startDate, endDate);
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
