using Pocket.Server.Application.Process.Dtos;
using Pocket.Server.Application.Process.Services;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Process;

/// <summary>
/// 工艺路线 API 服务
/// </summary>
public class ProcessGroupAppService : IDynamicApiController
{
    private readonly IProcessService _processService;

    public ProcessGroupAppService(IProcessService processService)
    {
        _processService = processService;
    }

    /// <summary>
    /// 分页查询工艺路线列表
    /// </summary>
    [Authorize]
    public PageOutput<ProcessGroupOutput> GetList([FromQuery] ProcessGroupQueryInput input)
    {
        return _processService.GetGroupList(input);
    }

    /// <summary>
    /// 根据 ID 获取工艺路线
    /// </summary>
    [Authorize]
    public ProcessGroupOutput GetById([FromQuery] long id)
    {
        return _processService.GetGroupById(id);
    }

    /// <summary>
    /// 新增工艺路线
    /// </summary>
    [Authorize]
    [HttpPost("post")]
    public void Post(ProcessGroupInput input)
    {
        _processService.CreateGroup(input);
    }

    /// <summary>
    /// 编辑工艺路线
    /// </summary>
    [Authorize]
    [HttpPut("put")]
    public void Put(ProcessGroupInput input)
    {
        _processService.UpdateGroup(input);
    }

    /// <summary>
    /// 删除工艺路线
    /// </summary>
    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _processService.DeleteGroup(id);
    }
}
