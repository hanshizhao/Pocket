namespace Pocket.Server.Application.Process.Dtos;

/// <summary>
/// 工艺路线查询输入（分页）
/// </summary>
public class ProcessGroupQueryInput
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
}
