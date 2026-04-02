using Pocket.Server.Application.ProductionPlan.Dtos;
using Pocket.Server.Application.ProductionPlan.Services;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.ProductionPlan;

/// <summary>
/// 生产计划 API 服务
/// </summary>
public class ProductionPlanAppService : IDynamicApiController
{
    private readonly IProductionPlanService _planService;

    public ProductionPlanAppService(IProductionPlanService planService)
    {
        _planService = planService;
    }

    [Authorize]
    [HttpGet("unscheduled-colors")]
    public List<UnscheduledColorOutput> GetUnscheduledColors()
    {
        return _planService.GetUnscheduledColors();
    }

    [Authorize]
    [HttpPost("post")]
    public void Post(ProductionPlanInput input)
    {
        _planService.Create(input);
    }

    [Authorize]
    [HttpGet("list")]
    public PageOutput<ProductionPlanOutput> GetList([FromQuery] ProductionPlanQueryInput input)
    {
        return _planService.GetList(input);
    }

    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _planService.Delete(id);
    }
}
