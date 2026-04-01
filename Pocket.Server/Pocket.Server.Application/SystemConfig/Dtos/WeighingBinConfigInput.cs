namespace Pocket.Server.Application.SystemConfig.Dtos;

/// <summary>
/// 称量槽配置更新输入
/// </summary>
public class WeighingBinConfigInput
{
    /// <summary>
    /// 配置 ID
    /// </summary>
    public long Id { get; set; }

    /// <summary>
    /// 槽名称
    /// </summary>
    public string Name { get; set; } = string.Empty;
}
