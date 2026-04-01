using Pocket.Server.Application.Process.Dtos;
using Pocket.Server.Application.Process.Services;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Process;

/// <summary>
/// 工艺节点 API 服务
/// </summary>
public class ProcessNodeAppService : IDynamicApiController
{
    private readonly IProcessService _processService;

    public ProcessNodeAppService(IProcessService processService)
    {
        _processService = processService;
    }

    /// <summary>
    /// 分页查询工艺节点列表
    /// </summary>
    [Authorize]
    public PageOutput<ProcessNodeOutput> GetList([FromQuery] ProcessNodeQueryInput input)
    {
        return _processService.GetNodeList(input);
    }

    /// <summary>
    /// 根据 ID 获取工艺节点
    /// </summary>
    [Authorize]
    public ProcessNodeOutput GetById([FromQuery] long id)
    {
        return _processService.GetNodeById(id);
    }

    /// <summary>
    /// 获取全部工艺节点（不分页）
    /// </summary>
    [Authorize]
    public List<ProcessNodeOutput> GetAll()
    {
        return _processService.GetNodeAll();
    }

    /// <summary>
    /// 新增工艺节点
    /// </summary>
    [Authorize]
    [HttpPost("post")]
    public void Post(ProcessNodeInput input)
    {
        _processService.CreateNode(input);
    }

    /// <summary>
    /// 编辑工艺节点
    /// </summary>
    [Authorize]
    [HttpPut("put")]
    public void Put(ProcessNodeInput input)
    {
        _processService.UpdateNode(input);
    }

    /// <summary>
    /// 删除工艺节点
    /// </summary>
    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _processService.DeleteNode(id);
    }
}
