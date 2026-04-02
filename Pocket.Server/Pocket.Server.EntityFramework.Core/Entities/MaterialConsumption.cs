using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 物料消耗记录
/// </summary>
public class MaterialConsumption : BaseEntity
{
    public long ColorId { get; set; }

    public long MaterialId { get; set; }

    /// <summary>
    /// 物料单价
    /// </summary>
    public decimal MaterialPrice { get; set; }

    /// <summary>
    /// 消耗数量
    /// </summary>
    public decimal ConsumedQty { get; set; }

    /// <summary>
    /// 操作员姓名（可选，批量录入场景可省略）
    /// </summary>
    public string OperatorName { get; set; }

    /// <summary>
    /// 软删除标记
    /// </summary>
    public bool IsDeleted { get; set; }

    /// <summary>
    /// 导航属性：颜色（ContractColor）
    /// </summary>
    public ContractColor Color { get; set; }

    /// <summary>
    /// 导航属性：物料
    /// </summary>
    public Material Material { get; set; }
}
