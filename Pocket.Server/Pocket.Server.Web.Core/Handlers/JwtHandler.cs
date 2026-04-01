using Furion.Authorization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace Pocket.Server.Web.Core;

public class JwtHandler : AppAuthorizeHandler
{
    public override Task<bool> PipelineAsync(AuthorizationHandlerContext context, DefaultHttpContext httpContext)
    {
        var userIdClaim = httpContext.User?.FindFirst("UserId");
        if (userIdClaim == null)
        {
            return Task.FromResult(false);
        }

        if (!long.TryParse(userIdClaim.Value, out var userId) || userId <= 0)
        {
            return Task.FromResult(false);
        }

        return Task.FromResult(true);
    }
}
