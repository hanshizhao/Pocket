namespace Pocket.Server.Application.Material.Dtos;

/// <summary>
/// 物料输出
/// </summary>
public class MaterialOutput
{
    /// <summary>
    /// 物料 ID
    /// </summary>
    public long Id { get; set; }

    /// <summary>
    /// 物料类型：1=染料, 2=助剂, 3=化学品
    /// </summary>
    public int Type { get; set; }

    /// <summary>
    /// 物料编码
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
    /// 创建时间
    /// </summary>
    public DateTime CreatedTime { get; set; }
}
