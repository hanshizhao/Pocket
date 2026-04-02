using Pocket.Server.Application.Weighing.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Weighing.Services;

/// <summary>
/// 称料服务接口 — 从处方生成称料单/状态更新/助剂称量任务
/// </summary>
public interface IWeighingService
{
    /// <summary>
    /// 从处方生成称料单
    /// </summary>
    long GenerateFromFormula(long formulaId);

    /// <summary>
    /// 更新称料单状态
    /// </summary>
    void UpdateStatus(long id, int status);

    /// <summary>
    /// 分页查询称料记录
    /// </summary>
    PageOutput<WeighingRecordOutput> GetList(WeighingRecordQueryInput input);

    /// <summary>
    /// 获取称料记录详情
    /// </summary>
    WeighingRecordOutput GetById(long id);

    /// <summary>
    /// 创建助剂称量任务
    /// </summary>
    long CreateWeighingTask(WeighingTaskInput input);

    /// <summary>
    /// 获取最近 N 条工单
    /// </summary>
    List<WeighingTaskOutput> GetRecentTasks(int count);

    /// <summary>
    /// 获取打印数据
    /// </summary>
    WeighingTaskOutput GetPrintData(long id);
}
