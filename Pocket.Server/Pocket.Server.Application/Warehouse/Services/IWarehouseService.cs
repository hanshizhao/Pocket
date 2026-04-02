using Pocket.Server.Application.Warehouse.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Warehouse.Services;

/// <summary>
/// 质检入库服务接口
/// </summary>
public interface IWarehouseService
{
    long Create(WarehouseEntryInput input, string operatorName);
    void Update(long id, WarehouseEntryInput input, string operatorName);
    void Delete(long id);
    PageOutput<WarehouseEntryOutput> GetList(WarehouseEntryQueryInput input);
    WarehouseEntryOutput GetById(long id);
    List<DailyReportOutput> GetDailyReport(DateTime? startDate, DateTime? endDate);
}
