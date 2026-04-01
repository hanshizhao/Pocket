using Pocket.Server.Application.User.Dtos;
using Pocket.Server.Core.Models;
using UserEntity = Pocket.Server.EntityFramework.Core.Entities.User;

namespace Pocket.Server.Application;

/// <summary>
/// 用户服务实现
/// </summary>
public class UserService : IUserService, IScoped
{
    private readonly IRepository<UserEntity> _userRepository;

    public UserService(IRepository<UserEntity> userRepository)
    {
        _userRepository = userRepository;
    }

    /// <summary>
    /// 分页查询用户列表
    /// </summary>
    public PageOutput<UserOutput> GetList(UserQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);
        var query = _userRepository.AsQueryable(false);

        if (!string.IsNullOrWhiteSpace(input.Username))
            query = query.Where(u => u.Username.Contains(input.Username));

        if (!string.IsNullOrWhiteSpace(input.RealName))
            query = query.Where(u => u.RealName.Contains(input.RealName));

        if (!string.IsNullOrWhiteSpace(input.Department))
            query = query.Where(u => u.Department.Contains(input.Department));

        if (input.Status.HasValue)
            query = query.Where(u => u.Status == input.Status.Value);

        var total = query.Count();
        var items = query
            .Include(u => u.Role)
            .OrderByDescending(u => u.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new UserOutput
            {
                Id = u.Id,
                Username = u.Username,
                RealName = u.RealName,
                Phone = u.Phone,
                Department = u.Department,
                RoleId = u.RoleId,
                RoleName = u.Role != null ? u.Role.Name : null,
                Status = u.Status,
                CreatedTime = u.CreatedTime.DateTime
            })
            .ToList();

        return PageOutput<UserOutput>.Create(pageNumber, pageSize, total, items);
    }

    /// <summary>
    /// 根据 ID 获取用户
    /// </summary>
    public UserOutput GetById(long id)
    {
        var user = _userRepository.AsQueryable(false)
            .Include(u => u.Role)
            .FirstOrDefault(u => u.Id == id);

        if (user == null)
            throw Oops.Oh("用户不存在");

        return new UserOutput
        {
            Id = user.Id,
            Username = user.Username,
            RealName = user.RealName,
            Phone = user.Phone,
            Department = user.Department,
            RoleId = user.RoleId,
            RoleName = user.Role != null ? user.Role.Name : null,
            Status = user.Status,
            CreatedTime = user.CreatedTime.DateTime
        };
    }

    /// <summary>
    /// 创建用户
    /// </summary>
    public void Create(UserInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Username))
            throw Oops.Oh("用户名不能为空");
        if (string.IsNullOrWhiteSpace(input.Password))
            throw Oops.Oh("密码不能为空");

        if (_userRepository.AsQueryable().Any(u => u.Username == input.Username))
            throw Oops.Oh("用户名已存在");

        var user = new UserEntity
        {
            Username = input.Username,
            Password = BCrypt.Net.BCrypt.HashPassword(input.Password),
            RealName = input.RealName,
            Phone = input.Phone,
            Department = input.Department,
            RoleId = input.RoleId,
            Status = input.Status
        };

        _userRepository.Insert(user);
    }

    /// <summary>
    /// 更新用户
    /// </summary>
    public void Update(UserInput input)
    {
        if (input.Id == null)
            throw Oops.Oh("用户 ID 不能为空");

        var user = _userRepository.Find(input.Id.Value);
        if (user == null)
            throw Oops.Oh("用户不存在");

        // 检查用户名唯一性（排除自身）
        if (_userRepository.AsQueryable().Any(u => u.Username == input.Username && u.Id != input.Id.Value))
            throw Oops.Oh("用户名已存在");

        user.Username = input.Username;
        user.RealName = input.RealName;
        user.Phone = input.Phone;
        user.Department = input.Department;
        user.RoleId = input.RoleId;
        user.Status = input.Status;

        // 密码不为空时才更新
        if (!string.IsNullOrWhiteSpace(input.Password))
            user.Password = BCrypt.Net.BCrypt.HashPassword(input.Password);

        _userRepository.Update(user);
    }

    /// <summary>
    /// 删除用户
    /// </summary>
    public void Delete(long id)
    {
        var user = _userRepository.Find(id);
        if (user == null)
            throw Oops.Oh("用户不存在");

        _userRepository.Delete(user);
    }

    /// <summary>
    /// 重置密码
    /// </summary>
    public void ResetPassword(long id, string newPassword)
    {
        if (string.IsNullOrWhiteSpace(newPassword))
            throw Oops.Oh("新密码不能为空");

        var user = _userRepository.Find(id);
        if (user == null)
            throw Oops.Oh("用户不存在");

        user.Password = BCrypt.Net.BCrypt.HashPassword(newPassword);
        _userRepository.Update(user);
    }
}
