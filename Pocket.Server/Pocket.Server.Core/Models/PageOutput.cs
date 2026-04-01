using System;
using System.Collections.Generic;

namespace Pocket.Server.Core.Models;

/// <summary>
/// 通用分页输出
/// </summary>
public class PageOutput<T>
{
    /// <summary>
    /// 当前页码（从 1 开始）
    /// </summary>
    public int PageNumber { get; set; }

    /// <summary>
    /// 每页条数
    /// </summary>
    public int PageSize { get; set; }

    /// <summary>
    /// 总记录数
    /// </summary>
    public long TotalItemCount { get; set; }

    /// <summary>
    /// 总页数
    /// </summary>
    public int TotalPageCount { get; set; }

    /// <summary>
    /// 数据列表
    /// </summary>
    public List<T> Items { get; set; } = [];

    /// <summary>
    /// 创建分页输出（含页数计算，DRY 封装）
    /// </summary>
    public static PageOutput<T> Create(int pageNumber, int pageSize, long totalItemCount, List<T> items)
    {
        return new PageOutput<T>
        {
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalItemCount = totalItemCount,
            TotalPageCount = totalItemCount == 0 ? 0 : (int)Math.Ceiling((double)totalItemCount / pageSize),
            Items = items
        };
    }
}
