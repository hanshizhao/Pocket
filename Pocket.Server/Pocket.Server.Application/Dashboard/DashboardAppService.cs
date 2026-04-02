using Pocket.Server.Application.Consumption.Dtos;
using Pocket.Server.Application.Dashboard.Dtos;
using Pocket.Server.Application.Dashboard.Services;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Dashboard;

/// <summary>
/// 数据报表看板 API 服务
/// </summary>
public class DashboardAppService : IDynamicApiController
{
    private readonly IDashboardService _dashboardService;

    public DashboardAppService(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [Authorize]
    [HttpGet("sales-summary")]
    public SalesSummary GetSalesSummary([FromQuery] DateTime? start, [FromQuery] DateTime? end)
    {
        return _dashboardService.GetSalesSummary(start, end);
    }

    [Authorize]
    [HttpGet("production-summary")]
    public ProductionSummary GetProductionSummary([FromQuery] DateTime? start, [FromQuery] DateTime? end)
    {
        return _dashboardService.GetProductionSummary(start, end);
    }

    [Authorize]
    [HttpGet("consumption-summary")]
    public ConsumptionSummary GetConsumptionSummary([FromQuery] DateTime? start, [FromQuery] DateTime? end, [FromQuery] int? materialType)
    {
        return _dashboardService.GetConsumptionSummary(start, end, materialType);
    }

    [Authorize]
    [HttpGet("sales-detail")]
    public PageOutput<SalesDetailRow> GetSalesDetail([FromQuery] DateTime? start, [FromQuery] DateTime? end, [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 20)
    {
        return _dashboardService.GetSalesDetail(start, end, pageNumber, pageSize);
    }

    [Authorize]
    [HttpGet("production-detail")]
    public PageOutput<ProductionDetailRow> GetProductionDetail([FromQuery] DateTime? start, [FromQuery] DateTime? end, [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 20)
    {
        return _dashboardService.GetProductionDetail(start, end, pageNumber, pageSize);
    }

    [Authorize]
    [HttpGet("consumption-detail")]
    public PageOutput<ConsumptionDetailRow> GetConsumptionDetail([FromQuery] DateTime? start, [FromQuery] DateTime? end, [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 20)
    {
        return _dashboardService.GetConsumptionDetail(start, end, pageNumber, pageSize);
    }

    [Authorize]
    [HttpGet("cost-breakdown")]
    public CostDetailOutput GetCostBreakdown([FromQuery] long colorId)
    {
        return _dashboardService.GetCostBreakdown(colorId);
    }
}
