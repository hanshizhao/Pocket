using Pocket.Server.Application.Consumption.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Consumption.Services;

/// <summary>
/// 物料消耗服务接口
/// </summary>
public interface IConsumptionService
{
    void Create(ConsumptionInput input, string operatorName);
    void Update(long id, ConsumptionUpdateInput input, string operatorName);
    void Delete(long id);
    PageOutput<ConsumptionOutput> GetList(long? colorId, int pageNumber, int pageSize);
    CostDetailOutput GetCostDetail(long colorId);
    void RecalculateCost(long colorId);
}
