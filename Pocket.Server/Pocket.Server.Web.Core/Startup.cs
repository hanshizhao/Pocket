using Furion;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Pocket.Server.EntityFramework.Core;
using Pocket.Server.EntityFramework.Core.Entities;
using System.Linq;
using UserEntity = Pocket.Server.EntityFramework.Core.Entities.User;

namespace Pocket.Server.Web.Core;

public class Startup : AppStartup
{
    public void ConfigureServices(IServiceCollection services)
    {
        services.AddConsoleFormatter();
        services.AddJwt<JwtHandler>();

        services.AddCorsAccessor();

        services.AddControllers()
                .AddInjectWithUnifyResult();
    }

    public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
    {
        if (env.IsDevelopment())
        {
            app.UseDeveloperExceptionPage();
        }

        // 临时：重建数据库 + 种子数据（FEAT-007 迁移前移除）
        using (var scope = app.ApplicationServices.CreateScope())
        {
            var dbContext = scope.ServiceProvider.GetRequiredService<DefaultDbContext>();
            dbContext.Database.EnsureDeleted();
            dbContext.Database.EnsureCreated();

            SeedData(dbContext);
        }

        app.UseHttpsRedirection();

        app.UseRouting();

        app.UseCorsAccessor();

        app.UseAuthentication();
        app.UseAuthorization();

        app.UseInject(string.Empty);

        app.UseEndpoints(endpoints =>
        {
            endpoints.MapControllers();
        });
    }

    private static void SeedData(DefaultDbContext db)
    {
        var role = new Role
        {
            Name = "管理员",
            Code = "admin",
            Description = "系统管理员"
        };
        db.Set<Role>().Add(role);
        db.SaveChanges();

        var admin = new UserEntity
        {
            Username = "admin",
            Password = BCrypt.Net.BCrypt.HashPassword("admin123"),
            RealName = "系统管理员",
            Department = "IT",
            RoleId = role.Id,
            Status = 1
        };
        db.Set<UserEntity>().Add(admin);
        db.SaveChanges();
    }
}
