namespace Pocket.Server.Application.Permission.Dtos;

/// <summary>
/// 权限输出（树形结构）
/// </summary>
public class PermissionOutput
{
    /// <summary>
    /// 权限 ID
    /// </summary>
    public long Id { get; set; }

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
    /// 类型：1=菜单，2=按钮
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
    /// 子级权限列表
    /// </summary>
    public List<PermissionOutput> Children { get; set; }
}
