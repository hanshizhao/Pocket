using Pocket.Server.Application.Auth.Dtos;
using UserEntity = Pocket.Server.EntityFramework.Core.Entities.User;

namespace Pocket.Server.Application;

/// <summary>
/// 认证服务实现
/// </summary>
public class AuthService : IAuthService, IScoped
{
    private readonly IRepository<UserEntity> _userRepository;

    public AuthService(IRepository<UserEntity> userRepository)
    {
        _userRepository = userRepository;
    }

    /// <summary>
    /// 用户登录 — 验证密码并签发 JWT
    /// </summary>
    public LoginOutput Login(LoginInput input)
    {
        var user = _userRepository.AsQueryable()
            .Include(u => u.Role)
            .FirstOrDefault(u => u.Username == input.Username);

        // 防止时序攻击：用户不存在时仍执行 BCrypt 验证
        var passwordHash = user?.Password ?? "$2a$11$XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX";
        if (user == null || !BCrypt.Net.BCrypt.Verify(input.Password, passwordHash))
        {
            throw Oops.Oh("用户名或密码错误");
        }

        if (user.Status == 0)
        {
            throw Oops.Oh("该用户已被禁用");
        }

        var token = JWTEncryption.Encrypt(new Dictionary<string, object>
        {
            { "UserId", user.Id },
            { "UserName", user.Username }
        });

        return new LoginOutput
        {
            Token = token,
            UserId = user.Id,
            Username = user.Username,
            RealName = user.RealName,
            Department = user.Department,
            RoleCode = user.Role?.Code
        };
    }

    /// <summary>
    /// 获取当前登录用户信息
    /// </summary>
    public LoginOutput GetCurrentUser(long userId)
    {
        var user = _userRepository.AsQueryable()
            .Include(u => u.Role)
            .FirstOrDefault(u => u.Id == userId);

        if (user == null)
        {
            throw Oops.Oh("用户不存在");
        }

        if (user.Status == 0)
        {
            throw Oops.Oh("该用户已被禁用");
        }

        return new LoginOutput
        {
            UserId = user.Id,
            Username = user.Username,
            RealName = user.RealName,
            Department = user.Department,
            RoleCode = user.Role?.Code
        };
    }
}
