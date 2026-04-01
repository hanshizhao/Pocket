using Pocket.Server.Application.User.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application;

/// <summary>
/// 用户服务接口
/// </summary>
public interface IUserService
{
    /// <summary>
    /// 分页查询用户列表
    /// </summary>
    PageOutput<UserOutput> GetList(UserQueryInput input);

    /// <summary>
    /// 根据 ID 获取用户
    /// </summary>
    UserOutput GetById(long id);

    /// <summary>
    /// 创建用户
    /// </summary>
    void Create(UserInput input);

    /// <summary>
    /// 更新用户
    /// </summary>
    void Update(UserInput input);

    /// <summary>
    /// 删除用户
    /// </summary>
    void Delete(long id);

    /// <summary>
    /// 重置密码
    /// </summary>
    void ResetPassword(long id, string newPassword);
}
