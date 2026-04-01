namespace Pocket.Server.Application.Material.Dtos;

/// <summary>
/// 物料查询输入（分页）
/// </summary>
public class MaterialQueryInput
{
    /// <summary>
    /// 页码（从 1 开始）
    /// </summary>
    public int PageNumber { get; set; } = 1;

    /// <summary>
    /// 每页条数
    /// </summary>
    public int PageSize { get; set; } = 20;

    /// <summary>
    /// 关键词（模糊搜索编码或名称）
    /// </summary>
    public string Keyword { get; set; }

    /// <summary>
    /// 物料类型筛选：1=染料, 2=助剂, 3=化学品，null=全部
    /// </summary>
    public int? Type { get; set; }
}
