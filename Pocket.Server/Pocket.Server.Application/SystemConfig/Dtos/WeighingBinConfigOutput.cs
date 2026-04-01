namespace Pocket.Server.Application.SystemConfig.Dtos;

/// <summary>
/// 称量槽配置输出
/// </summary>
public class WeighingBinConfigOutput
{
    /// <summary>
    /// 配置 ID
    /// </summary>
    public long Id { get; set; }

    /// <summary>
    /// 槽号
    /// </summary>
    public int BinNumber { get; set; }

    /// <summary>
    /// 槽名称
    /// </summary>
    public string Name { get; set; }

    /// <summary>
    /// 创建时间
    /// </summary>
    public DateTime CreatedTime { get; set; }
}
