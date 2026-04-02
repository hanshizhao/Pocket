namespace Pocket.Server.Application.Formula.Dtos;

/// <summary>
/// 处方查询输入
/// </summary>
public class FormulaQueryInput
{
    public int PageNumber { get; set; } = 1;

    public int PageSize { get; set; } = 20;

    /// <summary>
    /// 处方状态筛选：0=未完成, 1=已完成, 2=已使用
    /// </summary>
    public int? Status { get; set; }

    /// <summary>
    /// 色位 ID 筛选
    /// </summary>
    public long? ColorId { get; set; }

    /// <summary>
    /// 关键词搜索（匹配订单号、客户、色位名称）
    /// </summary>
    public string Keyword { get; set; }
}
