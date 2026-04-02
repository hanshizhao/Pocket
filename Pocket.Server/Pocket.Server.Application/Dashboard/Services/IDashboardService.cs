using Pocket.Server.Application.Consumption.Dtos;
using Pocket.Server.Application.Dashboard.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Dashboard.Services;

/// <summary>
/// 数据报表看板服务接口
/// </summary>
public interface IDashboardService
{
    SalesSummary GetSalesSummary(DateTime? start, DateTime? end);
    ProductionSummary GetProductionSummary(DateTime? start, DateTime? end);
    ConsumptionSummary GetConsumptionSummary(DateTime? start, DateTime? end, int? materialType);
    PageOutput<SalesDetailRow> GetSalesDetail(DateTime? start, DateTime? end, int pageNumber, int pageSize);
    PageOutput<ProductionDetailRow> GetProductionDetail(DateTime? start, DateTime? end, int pageNumber, int pageSize);
    PageOutput<ConsumptionDetailRow> GetConsumptionDetail(DateTime? start, DateTime? end, int pageNumber, int pageSize);
    CostDetailOutput GetCostBreakdown(long colorId);
}
