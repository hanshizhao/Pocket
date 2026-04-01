using Pocket.Server.Application.Contract.Dtos;
using Pocket.Server.Application.Contract.Services;
using Pocket.Server.Core.Models;
using System.Security.Claims;

namespace Pocket.Server.Application.Contract;

/// <summary>
/// 合同管理 API 服务
/// </summary>
public class ContractAppService : IDynamicApiController
{
    private readonly IContractService _contractService;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public ContractAppService(IContractService contractService, IHttpContextAccessor httpContextAccessor)
    {
        _contractService = contractService;
        _httpContextAccessor = httpContextAccessor;
    }

    [Authorize]
    public PageOutput<ContractOutput> GetList([FromQuery] ContractQueryInput input)
    {
        return _contractService.GetList(input);
    }

    [Authorize]
    public ContractOutput GetById([FromQuery] long id)
    {
        return _contractService.GetById(id);
    }

    [Authorize]
    [HttpPost("post")]
    public long Post(ContractInput input)
    {
        return _contractService.Create(input);
    }

    [Authorize]
    [HttpPut("put")]
    public void Put([FromQuery] long id, ContractInput input)
    {
        _contractService.Update(id, input);
    }

    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _contractService.Delete(id);
    }

    [Authorize]
    [HttpPost("import-offer/{offerId}")]
    public long ImportFromOffer(long offerId)
    {
        return _contractService.ImportFromOffer(offerId);
    }

    [Authorize]
    [HttpPut("sales-approve")]
    public void SalesApprove(ContractApproveInput input)
    {
        var (userId, userName) = GetCurrentUser();
        _contractService.SalesApprove(input.ContractId, userId, userName);
    }

    [Authorize]
    [HttpPut("chief-approve")]
    public void ChiefApprove(ContractApproveInput input)
    {
        var (userId, userName) = GetCurrentUser();
        _contractService.ChiefApprove(input.ContractId, userId, userName);
    }

    [Authorize]
    [HttpPut("production-approve")]
    public void ProductionApprove(ContractApproveInput input)
    {
        var (userId, userName) = GetCurrentUser();
        _contractService.ProductionApprove(input.ContractId, userId, userName);
    }

    private (long userId, string userName) GetCurrentUser()
    {
        var user = _httpContextAccessor.HttpContext?.User;
        var userIdClaim = user?.FindFirst("UserId");
        var userNameClaim = user?.FindFirst(ClaimTypes.Name) ?? user?.FindFirst("UserName");

        if (userIdClaim == null || !long.TryParse(userIdClaim.Value, out var userId))
            throw Oops.Oh("无法获取当前用户信息");

        return (userId, userNameClaim?.Value ?? "");
    }
}
