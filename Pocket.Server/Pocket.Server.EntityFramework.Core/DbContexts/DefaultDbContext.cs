using Furion.DatabaseAccessor;
using Microsoft.EntityFrameworkCore;

namespace Pocket.Server.EntityFramework.Core;

[AppDbContext("Pocket.Server", DbProvider.Sqlite)]
public class DefaultDbContext : AppDbContext<DefaultDbContext>
{
    public DefaultDbContext(DbContextOptions<DefaultDbContext> options) : base(options)
    {
    }
}
