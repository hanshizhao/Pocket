# P1 基础设施 — 用户管理与认证授权 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 搭建系统基础设施：JWT 认证、RBAC 用户权限体系、登录/用户/角色管理。

**Architecture:** 后端 Furion Dynamic API 暴露 RESTful 接口，前端 TDesign 页面调用 API。JWT Token 认证，RBAC 权限模型（User→Role→Permission）。

**Tech Stack:** .NET 10, Furion v4, EF Core 10 + MySql.EntityFrameworkCore 10.0, Vue 3, TDesign, Pinia, Axios

---

## File Structure

### Backend (Pocket.Server)

```
Pocket.Server.Core/
  Entities/
    BaseEntity.cs                          ← 审计字段基类

Pocket.Server.EntityFramework.Core/
  DbContexts/
    DefaultDbContext.cs                    ← 修改：切换 MySQL，添加 DbSet
  Entities/
    User.cs
    Role.cs
    Permission.cs
    RolePermission.cs
  Configs/
    UserConfig.cs                          ← EF Core Fluent API 配置
    RoleConfig.cs
    PermissionConfig.cs
    RolePermissionConfig.cs

Pocket.Server.Application/
  System/
    SystemAppService.cs                    ← 保留
    Services/
      ISystemService.cs                    ← 保留
      SystemService.cs                     ← 保留
  Auth/
    Dtos/
      LoginInput.cs
      LoginOutput.cs
    Services/
      IAuthService.cs
      AuthService.cs
    AuthAppService.cs
  User/
    Dtos/
      UserInput.cs
      UserOutput.cs
      UserQueryInput.cs
    Services/
      IUserService.cs
      UserService.cs
    UserAppService.cs
  Role/
    Dtos/
      RoleInput.cs
      RoleOutput.cs
    Services/
      IRoleService.cs
      RoleService.cs
    RoleAppService.cs
  Permission/
    Dtos/
      PermissionOutput.cs
    Services/
      IPermissionService.cs
      PermissionService.cs
    PermissionAppService.cs
  Seed/
    SeedDataService.cs                     ← 种子数据

Pocket.Server.Web.Core/
  Handlers/
    JwtHandler.cs                          ← 修改：实现真正的 JWT 校验
  Startup.cs                               ← 修改：添加 JWT 配置

Pocket.Server.Web.Entry/
  appsettings.json                         ← 修改：添加 JWT 设置、连接字符串
  appsettings.Development.json             ← 修改：连接字符串名称修正
```

### Frontend (Pocket.Vue)

```
src/
  api/
    model/
      authModel.ts                         ← 认证相关类型
      userModel.ts                         ← 用户相关类型
      roleModel.ts                         ← 角色相关类型
      permissionModel.ts                   ← 修改：权限树类型
    auth.ts                                ← 认证 API
    user.ts                                ← 用户管理 API
    role.ts                                ← 角色管理 API
    permission.ts                          ← 修改：对接真实 API
  store/
    modules/
      user.ts                              ← 修改：对接真实登录 API
      permission.ts                        ← 修改：对接真实权限 API
  pages/
    login/                                 ← 修改：对接真实登录
    system/
      user/
        index.vue                          ← 用户管理页
        components/
          UserForm.vue                     ← 新增/编辑弹窗
      role/
        index.vue                          ← 角色管理页
        components/
          RoleForm.vue                     ← 新增/编辑弹窗
  router/
    modules/
      system.ts                            ← 系统管理路由
```

---

## Task 1: 后端基础设施 — 安装 MySQL 提供程序 + 配置连接

**Files:**
- Modify: `Pocket.Server.EntityFramework.Core/Pocket.Server.EntityFramework.Core.csproj`
- Modify: `Pocket.Server.Web.Entry/appsettings.json`
- Modify: `Pocket.Server.Web.Entry/appsettings.Development.json`
- Modify: `Pocket.Server.EntityFramework.Core/DbContexts/DefaultDbContext.cs`

- [ ] **Step 1: 安装 MySql.EntityFrameworkCore 包**

在 `Pocket.Server.EntityFramework.Core.csproj` 添加：
```xml
<PackageReference Include="MySql.EntityFrameworkCore" Version="10.0.0" />
```

同时移除 Pocket.Server.Core.csproj 中不需要的 Sqlite 相关引用（如果有）。

- [ ] **Step 2: 更新 DefaultDbContext 切换为 MySQL**

修改 `DefaultDbContext.cs`：
```csharp
using Furion.DatabaseAccessor;
using Microsoft.EntityFrameworkCore;

namespace Pocket.Server.EntityFramework.Core;

[AppDbContext("Pocket.Server", DbProvider.MySql)]
public class DefaultDbContext : AppDbContext<DefaultDbContext>
{
    public DefaultDbContext(DbContextOptions<DefaultDbContext> options) : base(options)
    {
    }
}
```

- [ ] **Step 3: 更新 appsettings.json — 添加 JWT 配置和连接字符串**

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.EntityFrameworkCore": "Information"
    }
  },
  "JWTSettings": {
    "ValidateIssuerSigningKey": true,
    "IssuerSigningKey": "Pocket_Server_Secret_Key_2026_CMYR_ERP_DoNotShare",
    "ValidateIssuer": true,
    "ValidIssuer": "Pocket.Server",
    "ValidateAudience": true,
    "ValidAudience": "Pocket.Vue",
    "ValidateLifetime": true,
    "ExpiredTime": 1440
  },
  "ConnectionStrings": {
    "Pocket.Server": ""
  }
}
```

> **安全注意：** `IssuerSigningKey` 仅用于开发环境。生产环境必须通过环境变量或密钥管理服务注入，不得写入配置文件。开发环境应使用独立的密钥，与生产密钥隔离。

- [ ] **Step 4: 更新 appsettings.Development.json — 修正连接字符串名称**

将连接字符串名从 `"Gentle"` 改为 `"Pocket.Server"`：
```json
{
  "ConnectionStrings": {
    "Pocket.Server": "Server=118.24.78.148;Port=13306;Database=pocket_db;User=root;Password=your_password;"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information"
    }
  }
}
```

- [ ] **Step 5: 验证项目能编译**

```bash
cd Pocket.Server && dotnet build
```

Expected: BUILD SUCCEEDED

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: switch EF Core to MySQL provider and configure JWT settings"
```

---

## Task 2: 后端实体 — BaseEntity + User / Role / Permission / RolePermission

**Files:**
- Create: `Pocket.Server.Core/Entities/BaseEntity.cs`
- Create: `Pocket.Server.EntityFramework.Core/Entities/User.cs`
- Create: `Pocket.Server.EntityFramework.Core/Entities/Role.cs`
- Create: `Pocket.Server.EntityFramework.Core/Entities/Permission.cs`
- Create: `Pocket.Server.EntityFramework.Core/Entities/RolePermission.cs`
- Create: `Pocket.Server.EntityFramework.Core/Configs/UserConfig.cs`
- Create: `Pocket.Server.EntityFramework.Core/Configs/RoleConfig.cs`
- Create: `Pocket.Server.EntityFramework.Core/Configs/PermissionConfig.cs`
- Create: `Pocket.Server.EntityFramework.Core/Configs/RolePermissionConfig.cs`
- Modify: `Pocket.Server.EntityFramework.Core/DbContexts/DefaultDbContext.cs`

- [ ] **Step 1: 创建 BaseEntity 审计基类**

`Pocket.Server.Core/Entities/BaseEntity.cs`：
```csharp
using Furion.DatabaseAccessor;

namespace Pocket.Server.Core.Entities;

/// <summary>
/// 审计基类。继承 Entity<long> 以启用 Furion 自动实体发现。
/// Entity<long> 自动提供: Id, CreatedTime, UpdatedTime, IsDeleted
/// </summary>
public abstract class BaseEntity : Entity<long>
{
    public long? CreatedBy { get; set; }
    public string? CreatedByName { get; set; }
    public long? UpdatedBy { get; set; }
    public string? UpdatedByName { get; set; }
}
```

- [ ] **Step 2: 创建 User 实体**

`Pocket.Server.EntityFramework.Core/Entities/User.cs`：
```csharp
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

public class User : BaseEntity
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string RealName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string Department { get; set; } = string.Empty;
    public long RoleId { get; set; }
    public int Status { get; set; } = 0;

    // Navigation
    public Role? Role { get; set; }
}
```

- [ ] **Step 3: 创建 Role 实体**

`Pocket.Server.EntityFramework.Core/Entities/Role.cs`：
```csharp
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

public class Role : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }

    // Navigation
    public List<RolePermission> RolePermissions { get; set; } = [];
}
```

- [ ] **Step 4: 创建 Permission 实体**

`Pocket.Server.EntityFramework.Core/Entities/Permission.cs`：
```csharp
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

public class Permission : BaseEntity
{
    public long? ParentId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public int Type { get; set; }
    public string? Path { get; set; }
    public string? Icon { get; set; }
    public int Sort { get; set; }

    // Navigation
    public Permission? Parent { get; set; }
    public List<Permission> Children { get; set; } = [];
}
```

- [ ] **Step 5: 创建 RolePermission 多对多实体**

`Pocket.Server.EntityFramework.Core/Entities/RolePermission.cs`：
```csharp
namespace Pocket.Server.EntityFramework.Core.Entities;

public class RolePermission
{
    public long RoleId { get; set; }
    public long PermissionId { get; set; }

    public Role? Role { get; set; }
    public Permission? Permission { get; set; }
}
```

- [ ] **Step 6: 创建 EF Core Fluent API 配置**

`Pocket.Server.EntityFramework.Core/Configs/UserConfig.cs`：
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class UserConfig : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.HasIndex(u => u.Username).IsUnique();
        builder.Property(u => u.Username).HasMaxLength(50).IsRequired();
        builder.Property(u => u.Password).HasMaxLength(200).IsRequired();
        builder.Property(u => u.RealName).HasMaxLength(50).IsRequired();
        builder.Property(u => u.Department).HasMaxLength(50).IsRequired();
        builder.HasOne(u => u.Role)
               .WithMany()
               .HasForeignKey(u => u.RoleId)
               .OnDelete(DeleteBehavior.Restrict);
        builder.HasQueryFilter(u => !u.IsDeleted);
    }
}
```

`Pocket.Server.EntityFramework.Core/Configs/RoleConfig.cs`：
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class RoleConfig : IEntityTypeConfiguration<Role>
{
    public void Configure(EntityTypeBuilder<Role> builder)
    {
        builder.HasIndex(r => r.Code).IsUnique();
        builder.Property(r => r.Name).HasMaxLength(50).IsRequired();
        builder.Property(r => r.Code).HasMaxLength(50).IsRequired();
        builder.HasMany(r => r.RolePermissions)
               .WithOne(rp => rp.Role)
               .HasForeignKey(rp => rp.RoleId)
               .OnDelete(DeleteBehavior.Cascade);
        builder.HasQueryFilter(r => !r.IsDeleted);
    }
}
```

`Pocket.Server.EntityFramework.Core/Configs/PermissionConfig.cs`：
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class PermissionConfig : IEntityTypeConfiguration<Permission>
{
    public void Configure(EntityTypeBuilder<Permission> builder)
    {
        builder.HasIndex(p => p.Code).IsUnique();
        builder.Property(p => p.Name).HasMaxLength(50).IsRequired();
        builder.Property(p => p.Code).HasMaxLength(100).IsRequired();
        builder.HasOne(p => p.Parent)
               .WithMany(p => p.Children)
               .HasForeignKey(p => p.ParentId)
               .OnDelete(DeleteBehavior.Restrict);
        builder.HasQueryFilter(p => !p.IsDeleted);
    }
}
```

`Pocket.Server.EntityFramework.Core/Configs/RolePermissionConfig.cs`：
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class RolePermissionConfig : IEntityTypeConfiguration<RolePermission>
{
    public void Configure(EntityTypeBuilder<RolePermission> builder)
    {
        builder.HasKey(rp => new { rp.RoleId, rp.PermissionId });
        builder.HasOne(rp => rp.Permission)
               .WithMany()
               .HasForeignKey(rp => rp.PermissionId)
               .OnDelete(DeleteBehavior.Cascade);
    }
}
```

- [ ] **Step 7: 更新 DefaultDbContext（仅注册复合键实体）**

> Furion 自动发现所有继承 `Entity<long>` 的实体（User, Role, Permission），无需手动添加 `DbSet`。
> 仅 `RolePermission`（复合键，不继承 `Entity<long>`）需要手动注册。

```csharp
using Furion.DatabaseAccessor;
using Microsoft.EntityFrameworkCore;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core;

[AppDbContext("Pocket.Server", DbProvider.MySql)]
public class DefaultDbContext : AppDbContext<DefaultDbContext>
{
    public DefaultDbContext(DbContextOptions<DefaultDbContext> options) : base(options)
    {
    }

    // User, Role, Permission 通过 Entity<long> 自动发现，无需手动注册
    // RolePermission 为复合键实体，需手动注册
    public DbSet<RolePermission> RolePermissions { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(DefaultDbContext).Assembly);
    }
}
```

- [ ] **Step 8: 验证编译**

```bash
cd Pocket.Server && dotnet build
```

- [ ] **Step 9: Commit**

```bash
git add -A && git commit -m "feat: add User/Role/Permission entities with EF Core configs"
```

---

## Task 3: 后端 DTO — 认证和用户管理数据传输对象

**Files:**
- Create: `Pocket.Server.Application/Auth/Dtos/LoginInput.cs`
- Create: `Pocket.Server.Application/Auth/Dtos/LoginOutput.cs`
- Create: `Pocket.Server.Application/User/Dtos/UserInput.cs`
- Create: `Pocket.Server.Application/User/Dtos/UserOutput.cs`
- Create: `Pocket.Server.Application/User/Dtos/UserQueryInput.cs`
- Create: `Pocket.Server.Application/Role/Dtos/RoleInput.cs`
- Create: `Pocket.Server.Application/Role/Dtos/RoleOutput.cs`
- Create: `Pocket.Server.Application/Permission/Dtos/PermissionOutput.cs`

- [ ] **Step 1: 创建所有 DTO 类**

`Auth/Dtos/LoginInput.cs`：
```csharp
namespace Pocket.Server.Application.Auth.Dtos;

public class LoginInput
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}
```

`Auth/Dtos/LoginOutput.cs`：
```csharp
namespace Pocket.Server.Application.Auth.Dtos;

public class LoginOutput
{
    public string Token { get; set; } = string.Empty;
    public long UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string RealName { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string RoleCode { get; set; } = string.Empty;
}
```

`User/Dtos/UserInput.cs`：
```csharp
namespace Pocket.Server.Application.User.Dtos;

public class UserInput
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string RealName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string Department { get; set; } = string.Empty;
    public long RoleId { get; set; }
}
```

`User/Dtos/UserOutput.cs`：
```csharp
namespace Pocket.Server.Application.User.Dtos;

public class UserOutput
{
    public long Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string RealName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string Department { get; set; } = string.Empty;
    public long RoleId { get; set; }
    public string RoleName { get; set; } = string.Empty;
    public int Status { get; set; }
    public DateTime CreatedTime { get; set; }
}
```

`User/Dtos/UserQueryInput.cs`：
```csharp
namespace Pocket.Server.Application.User.Dtos;

public class UserQueryInput
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public string? Keyword { get; set; }
    public string? Department { get; set; }
}
```

`Role/Dtos/RoleInput.cs`：
```csharp
namespace Pocket.Server.Application.Role.Dtos;

public class RoleInput
{
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public List<long> PermissionIds { get; set; } = [];
}
```

`Role/Dtos/RoleOutput.cs`：
```csharp
namespace Pocket.Server.Application.Role.Dtos;

public class RoleOutput
{
    public long Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public List<long> PermissionIds { get; set; } = [];
    public DateTime CreatedTime { get; set; }
}
```

`Permission/Dtos/PermissionOutput.cs`：
```csharp
namespace Pocket.Server.Application.Permission.Dtos;

public class PermissionOutput
{
    public long Id { get; set; }
    public long? ParentId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public int Type { get; set; }
    public string? Path { get; set; }
    public string? Icon { get; set; }
    public int Sort { get; set; }
    public List<PermissionOutput> Children { get; set; } = [];
}
```

- [ ] **Step 2: 验证编译**

```bash
cd Pocket.Server && dotnet build
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add DTOs for auth, user, role, permission"
```

---

## Task 4: 后端服务 — AuthService（登录 + JWT 签发）

**Files:**
- Create: `Pocket.Server.Application/Auth/Services/IAuthService.cs`
- Create: `Pocket.Server.Application/Auth/Services/AuthService.cs`
- Create: `Pocket.Server.Application/Auth/AuthAppService.cs`
- Modify: `Pocket.Server.Web.Core/Handlers/JwtHandler.cs`

- [ ] **Step 1: 创建 IAuthService 接口**

```csharp
using Pocket.Server.Application.Auth.Dtos;

namespace Pocket.Server.Application.Auth.Services;

public interface IAuthService
{
    LoginOutput Login(LoginInput input);
    LoginOutput GetCurrentUser(long userId);
}
```

- [ ] **Step 2: 创建 AuthService 实现**

```csharp
using Furion.DependencyInjection;
using Furion.Extensions;
using Microsoft.EntityFrameworkCore;
using Pocket.Server.Application.Auth.Dtos;
using Pocket.Server.EntityFramework.Core;

namespace Pocket.Server.Application.Auth.Services;

public class AuthService : IAuthService, ITransient
{
    private readonly IRepository<User> _userRepo;

    public AuthService(IRepository<User> userRepo)
    {
        _userRepo = userRepo;
    }

    public LoginOutput Login(LoginInput input)
    {
        var user = _userRepo.AsQueryable()
            .Include(u => u.Role)
            .FirstOrDefault(u => u.Username == input.Username && !u.IsDeleted);

        if (user == null)
            throw Oops.Oh("用户名或密码错误");

        if (!BCrypt.Net.BCrypt.Verify(input.Password, user.Password))
            throw Oops.Oh("用户名或密码错误");

        if (user.Status != 0)
            throw Oops.Oh("该账号已被禁用");

        var token = JWTEncryption.Encrypt(new Dictionary<string, object>
        {
            { "UserId", user.Id },
            { "Username", user.Username },
            { "RoleId", user.RoleId },
            { "RoleCode", user.Role?.Code ?? "" }
        });

        return new LoginOutput
        {
            Token = token,
            UserId = user.Id,
            Username = user.Username,
            RealName = user.RealName,
            Department = user.Department,
            RoleCode = user.Role?.Code ?? ""
        };
    }

    public LoginOutput GetCurrentUser(long userId)
    {
        var user = _userRepo.AsQueryable()
            .Include(u => u.Role)
            .FirstOrDefault(u => u.Id == userId && !u.IsDeleted)
            ?? throw Oops.Oh("用户不存在");

        return new LoginOutput
        {
            Token = "",
            UserId = user.Id,
            Username = user.Username,
            RealName = user.RealName,
            Department = user.Department,
            RoleCode = user.Role?.Code ?? ""
        };
    }
}
```

> 注意：需要在 Pocket.Server.Core.csproj 中添加 `<PackageReference Include="BCrypt.Net-Next" Version="4.0.3" />`

- [ ] **Step 3: 创建 AuthAppService**

```csharp
using Pocket.Server.Application.Auth.Dtos;
using Pocket.Server.Application.Auth.Services;

namespace Pocket.Server.Application.Auth;

public class AuthAppService : IDynamicApiController
{
    private readonly IAuthService _authService;

    public AuthAppService(IAuthService authService)
    {
        _authService = authService;
    }

    public LoginOutput Login(LoginInput input)
    {
        return _authService.Login(input);
    }

    public LoginOutput GetCurrentUser()
    {
        var userId = UserManager.UserId;
        return _authService.GetCurrentUser(userId.ToLong());
    }
}
```

- [ ] **Step 4: 更新 JwtHandler — 实现真正的 Token 校验**

```csharp
using Furion.Authorization;
using Furion.Extensions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using System.Threading.Tasks;

namespace Pocket.Server.Web.Core;

public class JwtHandler : AppAuthorizeHandler
{
    public override Task<bool> PipelineAsync(AuthorizationHandlerContext context, DefaultHttpContext httpContext)
    {
        // JWT 已由中间件自动验证，此处只需确认用户身份存在
        var userId = UserManager.UserId;
        if (userId != null && userId.ToLong() > 0)
            return Task.FromResult(true);

        return Task.FromResult(false);
    }
}
```

- [ ] **Step 5: 验证编译**

```bash
cd Pocket.Server && dotnet build
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: implement auth service with JWT login"
```

---

## Task 5: 后端服务 — UserService / RoleService / PermissionService

**Files:**
- Create: `Pocket.Server.Application/User/Services/IUserService.cs`
- Create: `Pocket.Server.Application/User/Services/UserService.cs`
- Create: `Pocket.Server.Application/User/UserAppService.cs`
- Create: `Pocket.Server.Application/Role/Services/IRoleService.cs`
- Create: `Pocket.Server.Application/Role/Services/RoleService.cs`
- Create: `Pocket.Server.Application/Role/RoleAppService.cs`
- Create: `Pocket.Server.Application/Permission/Services/IPermissionService.cs`
- Create: `Pocket.Server.Application/Permission/Services/PermissionService.cs`
- Create: `Pocket.Server.Application/Permission/PermissionAppService.cs`

- [ ] **Step 1: 创建 IUserService + UserService**

```csharp
// IUserService.cs
using Pocket.Server.Application.User.Dtos;

namespace Pocket.Server.Application.User.Services;

public interface IUserService
{
    PageOutput<UserOutput> GetList(UserQueryInput input);
    UserOutput GetById(long id);
    void Create(UserInput input);
    void Update(long id, UserInput input);
    void Delete(long id);
    void ResetPassword(long id, string newPassword);
}
```

```csharp
// UserService.cs
using Furion.DependencyInjection;
using Furion.Extensions;
using Microsoft.EntityFrameworkCore;
using Pocket.Server.Application.User.Dtos;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.Application.User.Services;

public class UserService : IUserService, ITransient
{
    private readonly IRepository<User> _repo;

    public UserService(IRepository<User> repo)
    {
        _repo = repo;
    }

    public PageOutput<UserOutput> GetList(UserQueryInput input)
    {
        var query = _repo.AsQueryable()
            .Include(u => u.Role)
            .Where(u => !u.IsDeleted);

        if (!string.IsNullOrWhiteSpace(input.Keyword))
            query = query.Where(u => u.Username.Contains(input.Keyword) || u.RealName.Contains(input.Keyword));

        if (!string.IsNullOrWhiteSpace(input.Department))
            query = query.Where(u => u.Department == input.Department);

        var total = query.Count();
        var items = query
            .OrderByDescending(u => u.CreatedTime)
            .Skip((input.PageNumber - 1) * input.PageSize)
            .Take(input.PageSize)
            .Select(u => new UserOutput
            {
                Id = u.Id,
                Username = u.Username,
                RealName = u.RealName,
                Phone = u.Phone,
                Department = u.Department,
                RoleId = u.RoleId,
                RoleName = u.Role != null ? u.Role.Name : "",
                Status = u.Status,
                CreatedTime = u.CreatedTime
            }).ToList();

        return new PageOutput<UserOutput>(input.PageNumber, input.PageSize, total, items);
    }

    public UserOutput GetById(long id)
    {
        var user = _repo.AsQueryable()
            .Include(u => u.Role)
            .FirstOrDefault(u => u.Id == id && !u.IsDeleted)
            ?? throw Oops.Oh("用户不存在");

        return new UserOutput
        {
            Id = user.Id,
            Username = user.Username,
            RealName = user.RealName,
            Phone = user.Phone,
            Department = user.Department,
            RoleId = user.RoleId,
            RoleName = user.Role?.Name ?? "",
            Status = user.Status,
            CreatedTime = user.CreatedTime
        };
    }

    public void Create(UserInput input)
    {
        if (_repo.AsQueryable().Any(u => u.Username == input.Username && !u.IsDeleted))
            throw Oops.Oh("用户名已存在");

        var user = new User
        {
            Username = input.Username,
            Password = BCrypt.Net.BCrypt.HashPassword(input.Password),
            RealName = input.RealName,
            Phone = input.Phone,
            Department = input.Department,
            RoleId = input.RoleId,
            CreatedBy = UserManager.UserId.ToLong(),
            CreatedByName = UserManager.UserName
        };
        _repo.Insert(user);
    }

    public void Update(long id, UserInput input)
    {
        var user = _repo.AsQueryable().FirstOrDefault(u => u.Id == id && !u.IsDeleted)
            ?? throw Oops.Oh("用户不存在");

        if (_repo.AsQueryable().Any(u => u.Username == input.Username && u.Id != id && !u.IsDeleted))
            throw Oops.Oh("用户名已存在");

        user.Username = input.Username;
        user.RealName = input.RealName;
        user.Phone = input.Phone;
        user.Department = input.Department;
        user.RoleId = input.RoleId;
        user.UpdatedBy = UserManager.UserId.ToLong();
        user.UpdatedByName = UserManager.UserName;
        user.UpdatedTime = DateTime.UtcNow;
        _repo.Update(user);
    }

    public void Delete(long id)
    {
        var user = _repo.AsQueryable().FirstOrDefault(u => u.Id == id && !u.IsDeleted)
            ?? throw Oops.Oh("用户不存在");
        user.IsDeleted = true;
        user.UpdatedBy = UserManager.UserId.ToLong();
        user.UpdatedByName = UserManager.UserName;
        user.UpdatedTime = DateTime.UtcNow;
        _repo.Update(user);
    }

    public void ResetPassword(long id, string newPassword)
    {
        var user = _repo.AsQueryable().FirstOrDefault(u => u.Id == id && !u.IsDeleted)
            ?? throw Oops.Oh("用户不存在");
        user.Password = BCrypt.Net.BCrypt.HashPassword(newPassword);
        user.UpdatedBy = UserManager.UserId.ToLong();
        user.UpdatedByName = UserManager.UserName;
        user.UpdatedTime = DateTime.UtcNow;
        _repo.Update(user);
    }
}
```

> **注意：** `PageOutput<T>` 需要在 Core 层定义一个通用分页输出类：
> ```csharp
> // Pocket.Server.Core/Models/PageOutput.cs
> namespace Pocket.Server.Core.Models;
> public class PageOutput<T>
> {
>     public int PageNumber { get; }
>     public int PageSize { get; }
>     public long TotalItemCount { get; }
>     public int TotalPageCount => (int)Math.Ceiling(TotalItemCount / (double)PageSize);
>     public List<T> Items { get; }
>     public PageOutput(int pageNumber, int pageSize, long total, List<T> items)
>     {
>         PageNumber = pageNumber;
>         PageSize = pageSize;
>         TotalItemCount = total;
>         Items = items;
>     }
> }
> ```

- [ ] **Step 2: 创建 UserAppService**

```csharp
using Pocket.Server.Application.User.Dtos;
using Pocket.Server.Application.User.Services;

namespace Pocket.Server.Application.User;

public class UserAppService : IDynamicApiController
{
    private readonly IUserService _userService;

    public UserAppService(IUserService userService)
    {
        _userService = userService;
    }

    public PageOutput<UserOutput> GetList([FromQuery] UserQueryInput input) => _userService.GetList(input);
    public UserOutput GetById(long id) => _userService.GetById(id);
    public void Post(UserInput input) => _userService.Create(input);
    public void Put(long id, UserInput input) => _userService.Update(id, input);
    public void Delete(long id) => _userService.Delete(id);

    [ApiDescriptionSettings(Name = "ResetPassword")]
    public void PutResetPassword(long id, string newPassword) => _userService.ResetPassword(id, newPassword);
}
```

- [ ] **Step 3: 创建 IRoleService + RoleService + RoleAppService**

```csharp
// IRoleService.cs
using Pocket.Server.Application.Role.Dtos;

namespace Pocket.Server.Application.Role.Services;

public interface IRoleService
{
    PageOutput<RoleOutput> GetList(int pageNumber, int pageSize);
    RoleOutput GetById(long id);
    void Create(RoleInput input);
    void Update(long id, RoleInput input);
    void Delete(long id);
    void SetPermissions(long id, List<long> permissionIds);
    List<RoleOutput> GetAll();
}
```

```csharp
// RoleService.cs
using Furion.DependencyInjection;
using Furion.Extensions;
using Microsoft.EntityFrameworkCore;
using Pocket.Server.Application.Role.Dtos;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.Application.Role.Services;

public class RoleService : IRoleService, ITransient
{
    private readonly IRepository<Role> _repo;
    private readonly IRepository<RolePermission> _rpRepo;

    public RoleService(IRepository<Role> repo, IRepository<RolePermission> rpRepo)
    {
        _repo = repo;
        _rpRepo = rpRepo;
    }

    public PageOutput<RoleOutput> GetList(int pageNumber, int pageSize)
    {
        var query = _repo.AsQueryable().Include(r => r.RolePermissions).Where(r => !r.IsDeleted);
        var total = query.Count();
        var items = query
            .OrderByDescending(r => r.CreatedTime)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new RoleOutput
            {
                Id = r.Id,
                Name = r.Name,
                Code = r.Code,
                Description = r.Description,
                PermissionIds = r.RolePermissions.Select(rp => rp.PermissionId).ToList(),
                CreatedTime = r.CreatedTime
            }).ToList();
        return new PageOutput<RoleOutput>(pageNumber, pageSize, total, items);
    }

    public RoleOutput GetById(long id)
    {
        var role = _repo.AsQueryable()
            .Include(r => r.RolePermissions)
            .FirstOrDefault(r => r.Id == id && !r.IsDeleted)
            ?? throw Oops.Oh("角色不存在");
        return new RoleOutput
        {
            Id = role.Id,
            Name = role.Name,
            Code = role.Code,
            Description = role.Description,
            PermissionIds = role.RolePermissions.Select(rp => rp.PermissionId).ToList(),
            CreatedTime = role.CreatedTime
        };
    }

    public void Create(RoleInput input)
    {
        if (_repo.AsQueryable().Any(r => r.Code == input.Code && !r.IsDeleted))
            throw Oops.Oh("角色编码已存在");
        var role = new Role
        {
            Name = input.Name,
            Code = input.Code,
            Description = input.Description,
            CreatedBy = UserManager.UserId.ToLong(),
            CreatedByName = UserManager.UserName
        };
        _repo.Insert(role);
        if (input.PermissionIds.Any())
            SetPermissions(role.Id, input.PermissionIds);
    }

    public void Update(long id, RoleInput input)
    {
        var role = _repo.AsQueryable().FirstOrDefault(r => r.Id == id && !r.IsDeleted)
            ?? throw Oops.Oh("角色不存在");
        if (_repo.AsQueryable().Any(r => r.Code == input.Code && r.Id != id && !r.IsDeleted))
            throw Oops.Oh("角色编码已存在");
        role.Name = input.Name;
        role.Code = input.Code;
        role.Description = input.Description;
        role.UpdatedBy = UserManager.UserId.ToLong();
        role.UpdatedByName = UserManager.UserName;
        role.UpdatedTime = DateTime.UtcNow;
        _repo.Update(role);
        SetPermissions(id, input.PermissionIds);
    }

    public void Delete(long id)
    {
        var role = _repo.AsQueryable().FirstOrDefault(r => r.Id == id && !r.IsDeleted)
            ?? throw Oops.Oh("角色不存在");
        role.IsDeleted = true;
        _repo.Update(role);
    }

    public void SetPermissions(long id, List<long> permissionIds)
    {
        var existing = _rpRepo.AsQueryable().Where(rp => rp.RoleId == id).ToList();
        _rpRepo.Delete(existing);
        foreach (var pid in permissionIds)
        {
            _rpRepo.Insert(new RolePermission { RoleId = id, PermissionId = pid });
        }
    }

    public List<RoleOutput> GetAll()
    {
        return _repo.AsQueryable()
            .Where(r => !r.IsDeleted)
            .OrderBy(r => r.Code)
            .Select(r => new RoleOutput
            {
                Id = r.Id,
                Name = r.Name,
                Code = r.Code,
                Description = r.Description
            }).ToList();
    }
}
```

```csharp
// RoleAppService.cs
using Pocket.Server.Application.Role.Dtos;
using Pocket.Server.Application.Role.Services;

namespace Pocket.Server.Application.Role;

public class RoleAppService : IDynamicApiController
{
    private readonly IRoleService _roleService;
    public RoleAppService(IRoleService roleService) { _roleService = roleService; }

    public PageOutput<RoleOutput> GetList([FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 20)
        => _roleService.GetList(pageNumber, pageSize);
    public RoleOutput GetById(long id) => _roleService.GetById(id);
    public void Post(RoleInput input) => _roleService.Create(input);
    public void Put(long id, RoleInput input) => _roleService.Update(id, input);
    public void Delete(long id) => _roleService.Delete(id);

    [ApiDescriptionSettings(Name = "Permissions")]
    public void PutPermissions(long id, List<long> permissionIds) => _roleService.SetPermissions(id, permissionIds);

    [ApiDescriptionSettings(Name = "All")]
    public List<RoleOutput> GetAll() => _roleService.GetAll();
}
```

- [ ] **Step 4: 创建 IPermissionService + PermissionService + PermissionAppService**

```csharp
// IPermissionService.cs
using Pocket.Server.Application.Permission.Dtos;

namespace Pocket.Server.Application.Permission.Services;

public interface IPermissionService
{
    List<PermissionOutput> GetTree();
    List<string> GetCodesByUserId(long userId);
}
```

```csharp
// PermissionService.cs
using Furion.DependencyInjection;
using Microsoft.EntityFrameworkCore;
using Pocket.Server.Application.Permission.Dtos;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.Application.Permission.Services;

public class PermissionService : IPermissionService, ITransient
{
    private readonly IRepository<Permission> _repo;
    private readonly IRepository<User> _userRepo;
    private readonly IRepository<RolePermission> _rpRepo;

    public PermissionService(
        IRepository<Permission> repo,
        IRepository<User> userRepo,
        IRepository<RolePermission> rpRepo)
    {
        _repo = repo;
        _userRepo = userRepo;
        _rpRepo = rpRepo;
    }

    public List<PermissionOutput> GetTree()
    {
        var all = _repo.AsQueryable()
            .Where(p => !p.IsDeleted)
            .OrderBy(p => p.Sort)
            .Select(p => new PermissionOutput
            {
                Id = p.Id,
                ParentId = p.ParentId,
                Name = p.Name,
                Code = p.Code,
                Type = p.Type,
                Path = p.Path,
                Icon = p.Icon,
                Sort = p.Sort
            }).ToList();

        return BuildTree(all, null);
    }

    public List<string> GetCodesByUserId(long userId)
    {
        var user = _userRepo.AsQueryable().FirstOrDefault(u => u.Id == userId && !u.IsDeleted);
        if (user == null) return [];

        var pids = _rpRepo.AsQueryable()
            .Where(rp => rp.RoleId == user.RoleId)
            .Select(rp => rp.PermissionId)
            .ToList();

        return _repo.AsQueryable()
            .Where(p => pids.Contains(p.Id) && !p.IsDeleted)
            .Select(p => p.Code)
            .ToList();
    }

    private static List<PermissionOutput> BuildTree(List<PermissionOutput> all, long? parentId)
    {
        return all.Where(p => p.ParentId == parentId)
            .Select(p =>
            {
                p.Children = BuildTree(all, p.Id);
                return p;
            }).ToList();
    }
}
```

```csharp
// PermissionAppService.cs
using Pocket.Server.Application.Permission.Dtos;
using Pocket.Server.Application.Permission.Services;

namespace Pocket.Server.Application.Permission;

public class PermissionAppService : IDynamicApiController
{
    private readonly IPermissionService _permissionService;
    public PermissionAppService(IPermissionService permissionService) { _permissionService = permissionService; }

    [ApiDescriptionSettings(Name = "Tree")]
    public List<PermissionOutput> GetTree() => _permissionService.GetTree();

    [ApiDescriptionSettings(Name = "UserCodes")]
    public List<string> GetUserCodes() => _permissionService.GetCodesByUserId(UserManager.UserId.ToLong());
}
```

- [ ] **Step 5: 验证编译**

```bash
cd Pocket.Server && dotnet build
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: add user, role, permission CRUD services"
```

---

## Task 6: 后端种子数据

**Files:**
- Create: `Pocket.Server.Application/Seed/SeedDataService.cs`
- Modify: `Pocket.Server.Web.Core/Startup.cs`

> **设计说明：** 采用 `SeedDataService`（ITransient）而非 `IEntitySeedData<T>` 接口。
> 原因：种子数据存在跨实体依赖（User→Role→Permission→RolePermission），需要严格按顺序执行。
> `IEntitySeedData<T>` 各类独立执行、顺序不可控，无法保证依赖关系。
> 使用硬编码 ID（雪花ID 与小整数不冲突）避免动态查询依赖。

- [ ] **Step 1: 创建 SeedDataService（使用硬编码 ID）**

```csharp
using Furion.DependencyInjection;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.Application.Seed;

public class SeedDataService : ITransient
{
    private readonly IRepository<Role> _roleRepo;
    private readonly IRepository<User> _userRepo;
    private readonly IRepository<Permission> _permRepo;
    private readonly IRepository<RolePermission> _rpRepo;

    // 硬编码种子 ID：小整数不与雪花 ID 冲突
    private const long AdminRoleId = 101;

    public SeedDataService(
        IRepository<Role> roleRepo,
        IRepository<User> userRepo,
        IRepository<Permission> permRepo,
        IRepository<RolePermission> rpRepo)
    {
        _roleRepo = roleRepo;
        _userRepo = userRepo;
        _permRepo = permRepo;
        _rpRepo = rpRepo;
    }

    public void Seed()
    {
        SeedPermissions();
        SeedRoles();
        SeedAdminUser();
    }

    private void SeedPermissions()
    {
        if (_permRepo.AsQueryable().Any()) return;

        var permissions = new List<Permission>
        {
            // 系统管理
            new() { Id = 1, Name = "系统管理", Code = "system", Type = 1, Path = "/system", Icon = "setting", Sort = 1 },
            new() { Id = 2, Name = "用户管理", Code = "system:user", Type = 2, Path = "/system/user", Icon = "usergroup", Sort = 1, ParentId = 1 },
            new() { Id = 3, Name = "新增用户", Code = "user:create", Type = 3, Sort = 1, ParentId = 2 },
            new() { Id = 4, Name = "编辑用户", Code = "user:update", Type = 3, Sort = 2, ParentId = 2 },
            new() { Id = 5, Name = "删除用户", Code = "user:delete", Type = 3, Sort = 3, ParentId = 2 },
            new() { Id = 6, Name = "角色管理", Code = "system:role", Type = 2, Path = "/system/role", Icon = "user-circle", Sort = 2, ParentId = 1 },
            new() { Id = 7, Name = "新增角色", Code = "role:create", Type = 3, Sort = 1, ParentId = 6 },
            new() { Id = 8, Name = "编辑角色", Code = "role:update", Type = 3, Sort = 2, ParentId = 6 },
            new() { Id = 9, Name = "删除角色", Code = "role:delete", Type = 3, Sort = 3, ParentId = 6 },

            // 主数据
            new() { Id = 10, Name = "主数据", Code = "master", Type = 1, Path = "/master", Icon = "server", Sort = 2 },
            new() { Id = 11, Name = "物料管理", Code = "master:material", Type = 2, Path = "/master/material", Icon = "shop", Sort = 1, ParentId = 10 },
            new() { Id = 12, Name = "机台管理", Code = "master:equipment", Type = 2, Path = "/master/equipment", Icon = "control-platform", Sort = 2, ParentId = 10 },
            new() { Id = 13, Name = "工艺管理", Code = "master:process", Type = 2, Path = "/master/process", Icon = "root-list", Sort = 3, ParentId = 10 },

            // 销售管理
            new() { Id = 14, Name = "销售管理", Code = "sales", Type = 1, Path = "/sales", Icon = "cart", Sort = 3 },
            new() { Id = 15, Name = "报价管理", Code = "sales:offer", Type = 2, Path = "/sales/offer", Icon = "file-icon", Sort = 1, ParentId = 14 },
            new() { Id = 16, Name = "合同管理", Code = "sales:contract", Type = 2, Path = "/sales/contract", Icon = "file-paste", Sort = 2, ParentId = 14 },

            // 生产管理
            new() { Id = 17, Name = "生产管理", Code = "production", Type = 1, Path = "/production", Icon = "precise-monitor", Sort = 4 },
            new() { Id = 18, Name = "处方管理", Code = "production:formula", Type = 2, Path = "/production/formula", Icon = "file-icon", Sort = 1, ParentId = 17 },
            new() { Id = 19, Name = "生产计划", Code = "production:plan", Type = 2, Path = "/production/plan", Icon = "calendar", Sort = 2, ParentId = 17 },
            new() { Id = 20, Name = "称料管理", Code = "production:weighing", Type = 2, Path = "/production/weighing", Icon = "swap", Sort = 3, ParentId = 17 },
            new() { Id = 21, Name = "助剂称量", Code = "production:weighing-task", Type = 2, Path = "/production/weighing-task", Icon = "swap", Sort = 4, ParentId = 17 },

            // 质量成本
            new() { Id = 22, Name = "质量成本", Code = "quality", Type = 1, Path = "/quality", Icon = "chart-bar", Sort = 5 },
            new() { Id = 23, Name = "质检入库", Code = "quality:warehouse", Type = 2, Path = "/quality/warehouse", Icon = "warehouse", Sort = 1, ParentId = 22 },
            new() { Id = 24, Name = "消耗统计", Code = "quality:consumption", Type = 2, Path = "/quality/consumption", Icon = "chart-line", Sort = 2, ParentId = 22 },
            new() { Id = 25, Name = "数据报表", Code = "quality:dashboard", Type = 2, Path = "/quality/dashboard", Icon = "dashboard", Sort = 3, ParentId = 22 },
        };

        foreach (var p in permissions) _permRepo.Insert(p);
    }

    private void SeedRoles()
    {
        if (_roleRepo.AsQueryable().Any()) return;

        var roles = new List<Role>
        {
            new() { Id = AdminRoleId, Name = "管理员", Code = "ADMIN", Description = "系统管理员，拥有所有权限" },
            new() { Id = 102, Name = "业务员", Code = "SALES", Description = "报价创建、合同管理" },
            new() { Id = 103, Name = "合同审核", Code = "CONTRACT_REVIEW", Description = "合同审核" },
            new() { Id = 104, Name = "化验室", Code = "LAB", Description = "报价定价、处方管理、物料管理" },
            new() { Id = 105, Name = "生产车间", Code = "PRODUCTION", Description = "生产计划、称料、质检入库" },
            new() { Id = 106, Name = "技术审核", Code = "TECH", Description = "报价技术审核" },
            new() { Id = 107, Name = "总经理", Code = "BOSS", Description = "报价最终审核" },
        };

        foreach (var r in roles) _roleRepo.Insert(r);

        // 管理员角色拥有所有权限（使用硬编码 ID，无需查询）
        for (var pid = 1; pid <= 25; pid++)
            _rpRepo.Insert(new RolePermission { RoleId = AdminRoleId, PermissionId = pid });
    }

    private void SeedAdminUser()
    {
        if (_userRepo.AsQueryable().Any(u => u.Username == "admin")) return;

        _userRepo.Insert(new User
        {
            Id = 1001,
            Username = "admin",
            Password = BCrypt.Net.BCrypt.HashPassword("admin123"),
            RealName = "系统管理员",
            Department = "管理员",
            RoleId = AdminRoleId,  // 硬编码 admin 角色 ID
            Status = 0
        });
    }
}
```

> **为什么用 SeedDataService 而非 IEntitySeedData：**
> 种子数据有严格的依赖链 Permission→Role→RolePermission→User。`IEntitySeedData<T>` 各自独立执行、无顺序保证，会导致依赖缺失。
> 硬编码 ID（小整数）与雪花 ID（19位大数）不冲突，Furion 的雪花生成器遇到非零 Id 会跳过。

- [ ] **Step 2: 在 Startup.cs 中触发种子数据**

在 `Pocket.Server.Web.Core/Startup.cs` 的 `Configure` 方法末尾添加：

```csharp
public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
{
    // ... 现有中间件 ...

    // 种子数据
    using var scope = app.ApplicationServices.CreateScope();
    var seedService = scope.ServiceProvider.GetRequiredService<SeedDataService>();
    seedService.Seed();
}
```

> 需要在 Startup.cs 中添加 `using Pocket.Server.Application.Seed;`

- [ ] **Step 3: 验证编译**

```bash
cd Pocket.Server && dotnet build
```

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: add seed data for admin, roles, permissions"
```

---

## Task 7: 后端数据库迁移

**Files:**
- Generate: `Pocket.Server.Database.Migrations/Migrations/...`

- [ ] **Step 1: 创建初始迁移**

```bash
cd Pocket.Server
dotnet ef migrations Add InitAuth --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
```

- [ ] **Step 2: 检查生成的迁移文件，确认表和索引正确**

- [ ] **Step 3: 应用迁移到数据库**

```bash
dotnet ef database update --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
```

> 确保开发环境 MySQL 连接可用

- [ ] **Step 4: 启动后端验证 Swagger**

```bash
cd Pocket.Server.Web.Entry
dotnet run
```

访问 `https://localhost:5001/api` 查看 Swagger，确认以下 API 存在：
- POST `/api/auth/login`
- GET `/api/auth/get-current-user`
- GET/POST/PUT/DELETE `/api/user/...`
- GET/POST/PUT/DELETE `/api/role/...`
- GET `/api/permission/tree`

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add initial database migration for auth tables"
```

---

## Task 8: 前端 — 认证 API + Store 对接真实后端

**Files:**
- Create: `Pocket.Vue/src/api/model/authModel.ts`
- Create: `Pocket.Vue/src/api/auth.ts`
- Modify: `Pocket.Vue/src/store/modules/user.ts`
- Modify: `Pocket.Vue/src/store/modules/permission.ts`
- Modify: `Pocket.Vue/src/utils/request/index.ts` (如果需要调整 token 拦截)

- [ ] **Step 1: 创建 authModel.ts 类型定义**

```typescript
// src/api/model/authModel.ts
export interface LoginData {
  username: string;
  password: string;
}

export interface LoginRes {
  token: string;
  userId: number;
  username: string;
  realName: string;
  department: string;
  roleCode: string;
}
```

- [ ] **Step 2: 创建 auth.ts API**

```typescript
// src/api/auth.ts
import type { LoginData, LoginRes } from '@/api/model/authModel';
import { request } from '@/utils/request';

export function login(data: LoginData) {
  return request.post<LoginRes>({ url: '/auth/login', data });
}

export function getCurrentUser() {
  return request.get<LoginRes>({ url: '/auth/get-current-user' });
}
```

- [ ] **Step 3: 修改 user store — 对接真实登录**

修改 `src/store/modules/user.ts`，将 mock login 替换为真实 API 调用：

```typescript
import { defineStore } from 'pinia';
import { login as loginApi, getCurrentUser } from '@/api/auth';
import type { LoginData } from '@/api/model/authModel';

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    userInfo: null as null | { name: string; roles: string[]; roleCode: string; department: string },
  }),
  getters: {},
  actions: {
    async login(loginForm: LoginData) {
      const res = await loginApi(loginForm);
      this.token = res.token;
      localStorage.setItem('token', res.token);
      this.userInfo = {
        name: res.realName,
        roles: ['all'],
        roleCode: res.roleCode,
        department: res.department,
      };
    },
    async getUserInfo() {
      if (this.userInfo) return this.userInfo;
      const res = await getCurrentUser();
      this.userInfo = {
        name: res.realName,
        roles: ['all'],
        roleCode: res.roleCode,
        department: res.department,
      };
      return this.userInfo;
    },
    logout() {
      this.token = '';
      this.userInfo = null;
      localStorage.removeItem('token');
    },
  },
  persist: {
    paths: ['token'],
  },
});
```

- [ ] **Step 4: 修改 permission store — 对接真实权限 API**

修改 `src/store/modules/permission.ts` 中的 `getMenuList` 调用，使其调用后端 `/api/permission/tree` 并转换为路由。

核心改动：`buildAsyncRoutes` 方法需要将后端返回的 Permission 树转换为 Vue Router 路由配置。

- [ ] **Step 5: 检查 request 工具的 token 附加方式**

确认 `src/utils/request/index.ts` 中的拦截器正确从 store 读取 token 并附加到 `Authorization: Bearer xxx` header。

- [ ] **Step 6: 修改登录页面对接真实 API**

修改 `src/pages/login/components/Login.vue`，调用 `userStore.login({ username, password })`，处理错误提示。

- [ ] **Step 7: 验证登录流程**

```bash
cd Pocket.Vue && npm run dev
```

访问 http://localhost:3002，用 admin/admin123 登录，确认跳转到首页。

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "feat: integrate frontend auth with real backend API"
```

---

## Task 9: 前端 — 用户管理 + 角色管理页面

**Files:**
- Create: `src/api/model/userModel.ts`
- Create: `src/api/model/roleModel.ts`
- Create: `src/api/user.ts`
- Create: `src/api/role.ts`
- Create: `src/pages/system/user/index.vue`
- Create: `src/pages/system/user/components/UserForm.vue`
- Create: `src/pages/system/role/index.vue`
- Create: `src/pages/system/role/components/RoleForm.vue`
- Create: `src/router/modules/system.ts`

- [ ] **Step 1: 创建 API 类型定义和 API 文件**

`src/api/model/userModel.ts`：
```typescript
export interface UserInfo {
  id: number;
  username: string;
  realName: string;
  phone?: string;
  department: string;
  roleId: number;
  roleName: string;
  status: number;
  createdTime: string;
}

export interface UserQuery {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
  department?: string;
}

export interface UserForm {
  username: string;
  password?: string;
  realName: string;
  phone?: string;
  department: string;
  roleId: number;
}
```

`src/api/model/roleModel.ts`：
```typescript
export interface RoleInfo {
  id: number;
  name: string;
  code: string;
  description?: string;
  permissionIds: number[];
  createdTime: string;
}

export interface RoleForm {
  name: string;
  code: string;
  description?: string;
  permissionIds: number[];
}
```

`src/api/user.ts`：
```typescript
import type { PageInfo } from '@/api/model/pageModel';
import type { UserForm, UserInfo, UserQuery } from '@/api/model/userModel';
import { request } from '@/utils/request';

export function getUserList(params: UserQuery) {
  return request.get<PageInfo<UserInfo>>({ url: '/user/get-list', params });
}

export function getUserById(id: number) {
  return request.get<UserInfo>({ url: `/user/get-by-id`, params: { id } });
}

export function createUser(data: UserForm) {
  return request.post({ url: '/user/post', data });
}

export function updateUser(id: number, data: UserForm) {
  return request.put({ url: `/user/put`, data: { id, ...data } });
}

export function deleteUser(id: number) {
  return request.delete({ url: `/user/delete`, params: { id } });
}

export function resetPassword(id: number, newPassword: string) {
  return request.put({ url: '/user/reset-password', data: { id, newPassword } });
}
```

`src/api/role.ts`：
```typescript
import type { PageInfo } from '@/api/model/pageModel';
import type { RoleForm, RoleInfo } from '@/api/model/roleModel';
import { request } from '@/utils/request';

export function getRoleList(pageNumber: number, pageSize: number) {
  return request.get<PageInfo<RoleInfo>>({ url: '/role/get-list', params: { pageNumber, pageSize } });
}

export function getRoleById(id: number) {
  return request.get<RoleInfo>({ url: `/role/get-by-id`, params: { id } });
}

export function createRole(data: RoleForm) {
  return request.post({ url: '/role/post', data });
}

export function updateRole(id: number, data: RoleForm) {
  return request.put({ url: `/role/put`, data: { id, ...data } });
}

export function deleteRole(id: number) {
  return request.delete({ url: `/role/delete`, params: { id } });
}

export function getAllRoles() {
  return request.get<RoleInfo[]>({ url: '/role/all' });
}

export function setRolePermissions(id: number, permissionIds: number[]) {
  return request.put({ url: `/role/permissions`, data: { id, permissionIds } });
}
```

> **注意：** 需要创建通用分页类型 `src/api/model/pageModel.ts`：
> ```typescript
> export interface PageInfo<T> {
>   pageNumber: number;
>   pageSize: number;
>   totalItemCount: number;
>   totalPageCount: number;
>   items: T[];
> }
> ```

- [ ] **Step 2: 创建用户管理页面**

`src/pages/system/user/index.vue` — 用户列表页：
- 使用 `t-table` 展示用户列表
- 顶部搜索栏：关键词输入 + 部门下拉筛选
- 操作按钮：新增用户、编辑、删除、重置密码
- 调用 `src/api/user.ts` 的 API

`src/pages/system/user/components/UserForm.vue` — 新增/编辑弹窗：
- `t-dialog` 弹窗
- 表单字段：用户名、密码（新增时必填）、真实姓名、手机号、部门（下拉选择）、角色（下拉选择，从 getAllRoles 获取）
- 编辑模式不显示密码字段（通过重置密码功能修改）

- [ ] **Step 3: 创建角色管理页面**

`src/pages/system/role/index.vue` — 角色列表页：
- `t-table` 展示角色列表
- 操作：新增、编辑、删除
- 编辑时弹出 RoleForm

`src/pages/system/role/components/RoleForm.vue` — 新增/编辑弹窗：
- 表单字段：角色名称、角色编码、描述
- 权限树：使用 `t-tree` 勾选权限菜单（数据从 `/api/permission/tree` 获取）
- 保存时提交 permissionIds

- [ ] **Step 4: 创建路由模块**

`src/router/modules/system.ts`：
```typescript
import Layout from '@/layouts/index.vue';

export default [
  {
    path: '/system',
    component: Layout,
    redirect: '/system/user',
    name: 'system',
    meta: { title: { zh_CN: '系统管理', en_US: 'System' }, icon: 'setting' },
    children: [
      {
        path: 'user',
        name: 'SystemUser',
        component: () => import('@/pages/system/user/index.vue'),
        meta: { title: { zh_CN: '用户管理', en_US: 'User Management' } },
      },
      {
        path: 'role',
        name: 'SystemRole',
        component: () => import('@/pages/system/role/index.vue'),
        meta: { title: { zh_CN: '角色管理', en_US: 'Role Management' } },
      },
    ],
  },
];
```

- [ ] **Step 5: 验证页面功能**

```bash
cd Pocket.Vue && npm run dev
```

登录后确认侧边栏出现"系统管理"菜单，能正常访问用户管理和角色管理页面，CRUD 操作正常。

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: add system management pages (user & role)"
```

---

## Task 10: 集成测试 — P1 完整流程验证

- [ ] **Step 1: 启动后端**

```bash
cd Pocket.Server.Web.Entry && dotnet run
```

- [ ] **Step 2: 启动前端**

```bash
cd Pocket.Vue && npm run dev
```

- [ ] **Step 3: 验证以下功能**

- [ ] 使用 admin/admin123 登录成功，跳转到首页
- [ ] 侧边栏显示系统管理菜单
- [ ] 用户管理：查看列表、新增用户、编辑用户、删除用户、重置密码
- [ ] 角色管理：查看列表、新增角色（选择权限）、编辑角色、删除角色
- [ ] 未登录时访问其他页面会跳转到登录页
- [ ] 新创建的用户能正常登录
- [ ] 删除的用户无法登录

- [ ] **Step 4: Final Commit**

```bash
git add -A && git commit -m "feat: complete P1 infrastructure - auth, user, role management"
```
