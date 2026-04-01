using Pocket.Server.Application.User.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application;

/// <summary>
/// 用户管理 API 服务
/// </summary>
public class UserAppService : IDynamicApiController
{
    private readonly IUserService _userService;

    public UserAppService(IUserService userService)
    {
        _userService = userService;
    }

    /// <summary>
    /// 分页查询用户列表
    /// </summary>
    [Authorize]
    public PageOutput<UserOutput> GetList([FromQuery] UserQueryInput input)
    {
        return _userService.GetList(input);
    }

    /// <summary>
    /// 根据 ID 获取用户
    /// </summary>
    [Authorize]
    public UserOutput GetById([FromQuery] long id)
    {
        return _userService.GetById(id);
    }

    /// <summary>
    /// 新增用户
    /// </summary>
    [Authorize]
    [HttpPost("post")]
    public void Post(UserInput input)
    {
        _userService.Create(input);
    }

    /// <summary>
    /// 编辑用户
    /// </summary>
    [Authorize]
    [HttpPut("put")]
    public void Put(UserInput input)
    {
        _userService.Update(input);
    }

    /// <summary>
    /// 删除用户
    /// </summary>
    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _userService.Delete(id);
    }

    /// <summary>
    /// 重置密码
    /// </summary>
    [Authorize]
    public void PutResetPassword(ResetPasswordInput input)
    {
        _userService.ResetPassword(input.Id, input.NewPassword);
    }
}
