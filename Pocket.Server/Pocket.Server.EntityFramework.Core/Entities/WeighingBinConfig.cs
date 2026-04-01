using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 称量槽配置实体
/// </summary>
public class WeighingBinConfig : BaseEntity
{
    /// <summary>
    /// 槽号（唯一）
    /// </summary>
    public int BinNumber { get; set; }

    /// <summary>
    /// 槽名称
    /// </summary>
    public string Name { get; set; }
}
