using Furion;
using System.Reflection;

namespace Pocket.Server.Web.Entry;

public class SingleFilePublish : ISingleFilePublish
{
    public Assembly[] IncludeAssemblies()
    {
        return Array.Empty<Assembly>();
    }

    public string[] IncludeAssemblyNames()
    {
        return new[]
        {
            "Pocket.Server.Application",
            "Pocket.Server.Core",
            "Pocket.Server.EntityFramework.Core",
            "Pocket.Server.Web.Core"
        };
    }
}