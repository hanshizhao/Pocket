using Furion;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Pocket.Server.Application.Seed;
using Pocket.Server.EntityFramework.Core;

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

        // 重建数据库（仅开发环境，FEAT-007 迁移前使用）
        if (env.IsDevelopment())
        {
            using var dbScope = app.ApplicationServices.CreateScope();
            var dbContext = dbScope.ServiceProvider.GetRequiredService<DefaultDbContext>();
            dbContext.Database.EnsureDeleted();
            dbContext.Database.EnsureCreated();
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

        // 种子数据初始化
        using (var scope = app.ApplicationServices.CreateScope())
        {
            var seedService = scope.ServiceProvider.GetRequiredService<SeedDataService>();
            seedService.Seed();
        }
    }
}
