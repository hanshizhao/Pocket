using Pocket.Server.Application.Weighing.Dtos;
using Pocket.Server.Application.Weighing.Services;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Weighing;

/// <summary>
/// 称料管理 API 服务
/// </summary>
public class WeighingAppService : IDynamicApiController
{
    private readonly IWeighingService _weighingService;

    public WeighingAppService(IWeighingService weighingService)
    {
        _weighingService = weighingService;
    }

    [Authorize]
    [HttpPost("generate/{formulaId}")]
    public long Generate(long formulaId)
    {
        return _weighingService.GenerateFromFormula(formulaId);
    }

    [Authorize]
    [HttpPut("update-status")]
    public void UpdateStatus(WeighingStatusInput input)
    {
        _weighingService.UpdateStatus(input.Id, input.Status);
    }

    [Authorize]
    [HttpGet("list")]
    public PageOutput<WeighingRecordOutput> GetList([FromQuery] WeighingRecordQueryInput input)
    {
        return _weighingService.GetList(input);
    }

    [Authorize]
    [HttpGet("by-id")]
    public WeighingRecordOutput GetById([FromQuery] long id)
    {
        return _weighingService.GetById(id);
    }

    [Authorize]
    [HttpPost("task")]
    public long Task(WeighingTaskInput input)
    {
        return _weighingService.CreateWeighingTask(input);
    }

    [Authorize]
    [HttpGet("recent-tasks")]
    public List<WeighingTaskOutput> RecentTasks([FromQuery] int count = 15)
    {
        return _weighingService.GetRecentTasks(count);
    }

    [Authorize]
    [HttpGet("print-data")]
    public WeighingTaskOutput PrintData([FromQuery] long id)
    {
        return _weighingService.GetPrintData(id);
    }
}
