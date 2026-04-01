using Pocket.Server.Application.SystemConfig.Dtos;
using Pocket.Server.Application.SystemConfig.Services;

namespace Pocket.Server.Application.SystemConfig;

/// <summary>
/// 系统配置 API 服务
/// </summary>
public class SystemConfigAppService : IDynamicApiController
{
    private readonly ISystemConfigService _systemConfigService;

    public SystemConfigAppService(ISystemConfigService systemConfigService)
    {
        _systemConfigService = systemConfigService;
    }

    /// <summary>
    /// 获取全部系统参数
    /// </summary>
    [Authorize]
    public List<SystemParameterOutput> GetParameters()
    {
        return _systemConfigService.GetAllParameters();
    }

    /// <summary>
    /// 更新系统参数值
    /// </summary>
    [Authorize]
    [HttpPut("update-parameter")]
    public void UpdateParameter([FromQuery] long id, [FromQuery] string value)
    {
        _systemConfigService.UpdateParameter(id, value);
    }

    /// <summary>
    /// 获取全部称量槽配置
    /// </summary>
    [Authorize]
    public List<WeighingBinConfigOutput> GetBins()
    {
        return _systemConfigService.GetAllBins();
    }

    /// <summary>
    /// 更新称量槽配置
    /// </summary>
    [Authorize]
    [HttpPut("update-bin")]
    public void UpdateBin(WeighingBinConfigInput input)
    {
        _systemConfigService.UpdateBin(input);
    }
}
