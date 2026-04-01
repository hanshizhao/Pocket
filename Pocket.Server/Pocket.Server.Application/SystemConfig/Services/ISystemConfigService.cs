using Pocket.Server.Application.SystemConfig.Dtos;

namespace Pocket.Server.Application.SystemConfig.Services;

/// <summary>
/// 系统配置服务接口
/// </summary>
public interface ISystemConfigService
{
    /// <summary>
    /// 获取全部系统参数
    /// </summary>
    List<SystemParameterOutput> GetAllParameters();

    /// <summary>
    /// 更新系统参数值
    /// </summary>
    void UpdateParameter(long id, string value);

    /// <summary>
    /// 获取全部称量槽配置
    /// </summary>
    List<WeighingBinConfigOutput> GetAllBins();

    /// <summary>
    /// 更新称量槽配置
    /// </summary>
    void UpdateBin(WeighingBinConfigInput input);

    /// <summary>
    /// 初始化种子数据（系统参数 + 称量槽配置）
    /// </summary>
    void SeedDefaults();
}
