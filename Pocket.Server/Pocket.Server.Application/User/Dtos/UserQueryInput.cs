namespace Pocket.Server.Application.User.Dtos;

/// <summary>
/// 用户查询输入（分页）
/// </summary>
public class UserQueryInput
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
    /// 用户名（模糊搜索）
    /// </summary>
    public string Username { get; set; }

    /// <summary>
    /// 真实姓名（模糊搜索）
    /// </summary>
    public string RealName { get; set; }

    /// <summary>
    /// 部门（模糊搜索）
    /// </summary>
    public string Department { get; set; }

    /// <summary>
    /// 状态筛选：1=启用，0=禁用，null=全部
    /// </summary>
    public int? Status { get; set; }
}
