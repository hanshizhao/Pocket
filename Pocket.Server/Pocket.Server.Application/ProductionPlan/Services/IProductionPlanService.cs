using Pocket.Server.Application.ProductionPlan.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.ProductionPlan.Services;

/// <summary>
/// 生产计划服务接口 — 未排产颜色查询/批量创建/按日查询/取消
/// </summary>
public interface IProductionPlanService
{
    /// <summary>
    /// 获取未排产颜色列表（合同已审核且未排产的色位）
    /// </summary>
    List<UnscheduledColorOutput> GetUnscheduledColors();

    /// <summary>
    /// 批量创建生产计划（同时更新 ContractColor.SchedulingStatus）
    /// </summary>
    void Create(ProductionPlanInput input);

    /// <summary>
    /// 分页查询生产计划
    /// </summary>
    PageOutput<ProductionPlanOutput> GetList(ProductionPlanQueryInput input);

    /// <summary>
    /// 取消生产计划（恢复 ContractColor.SchedulingStatus）
    /// </summary>
    void Delete(long id);
}
