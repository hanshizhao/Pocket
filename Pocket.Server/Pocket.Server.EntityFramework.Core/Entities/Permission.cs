using System.Collections.Generic;
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

/// <summary>
/// 权限实体（菜单/按钮）
/// </summary>
public class Permission : BaseEntity
{
    /// <summary>
    /// 父级权限 ID
    /// </summary>
    public long? ParentId { get; set; }

    /// <summary>
    /// 权限名称
    /// </summary>
    public string Name { get; set; }

    /// <summary>
    /// 权限编码
    /// </summary>
    public string Code { get; set; }

    /// <summary>
    /// 类型：1=目录，2=菜单，3=按钮
    /// </summary>
    public int Type { get; set; }

    /// <summary>
    /// 路由路径
    /// </summary>
    public string Path { get; set; }

    /// <summary>
    /// 图标
    /// </summary>
    public string Icon { get; set; }

    /// <summary>
    /// 排序
    /// </summary>
    public int Sort { get; set; }

    /// <summary>
    /// 导航属性 — 父级权限
    /// </summary>
    public Permission Parent { get; set; }

    /// <summary>
    /// 导航属性 — 子级权限列表
    /// </summary>
    public List<Permission> Children { get; set; }
}
