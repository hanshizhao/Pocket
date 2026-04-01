using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 物料实体
/// </summary>
public class Material : BaseEntity
{
    /// <summary>
    /// 物料类型：1=染料, 2=助剂, 3=化学品
    /// </summary>
    public int Type { get; set; }

    /// <summary>
    /// 物料编码（唯一）
    /// </summary>
    public string Code { get; set; }

    /// <summary>
    /// 物料名称
    /// </summary>
    public string Name { get; set; }

    /// <summary>
    /// 产地
    /// </summary>
    public string Origin { get; set; }

    /// <summary>
    /// 品牌
    /// </summary>
    public string Brand { get; set; }

    /// <summary>
    /// 单位
    /// </summary>
    public string Unit { get; set; }

    /// <summary>
    /// 单价
    /// </summary>
    public decimal UnitPrice { get; set; }

    /// <summary>
    /// 备注
    /// </summary>
    public string Remark { get; set; }

    /// <summary>
    /// 软删除标记
    /// </summary>
    public bool IsDeleted { get; set; }
}
