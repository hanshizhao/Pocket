using Pocket.Server.Application.Process.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Process.Services;

/// <summary>
/// 工艺管理服务接口
/// </summary>
public interface IProcessService
{
    // ===== 工艺节点 =====

    /// <summary>
    /// 分页查询工艺节点列表
    /// </summary>
    PageOutput<ProcessNodeOutput> GetNodeList(ProcessNodeQueryInput input);

    /// <summary>
    /// 根据 ID 获取工艺节点
    /// </summary>
    ProcessNodeOutput GetNodeById(long id);

    /// <summary>
    /// 获取全部工艺节点（不分页）
    /// </summary>
    List<ProcessNodeOutput> GetNodeAll();

    /// <summary>
    /// 创建工艺节点
    /// </summary>
    void CreateNode(ProcessNodeInput input);

    /// <summary>
    /// 更新工艺节点
    /// </summary>
    void UpdateNode(ProcessNodeInput input);

    /// <summary>
    /// 删除工艺节点
    /// </summary>
    void DeleteNode(long id);

    // ===== 工艺路线 =====

    /// <summary>
    /// 分页查询工艺路线列表
    /// </summary>
    PageOutput<ProcessGroupOutput> GetGroupList(ProcessGroupQueryInput input);

    /// <summary>
    /// 根据 ID 获取工艺路线（含节点详情）
    /// </summary>
    ProcessGroupOutput GetGroupById(long id);

    /// <summary>
    /// 创建工艺路线
    /// </summary>
    void CreateGroup(ProcessGroupInput input);

    /// <summary>
    /// 更新工艺路线
    /// </summary>
    void UpdateGroup(ProcessGroupInput input);

    /// <summary>
    /// 删除工艺路线
    /// </summary>
    void DeleteGroup(long id);
}
