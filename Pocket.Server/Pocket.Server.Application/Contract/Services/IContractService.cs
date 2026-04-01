using Pocket.Server.Application.Contract.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Contract.Services;

public interface IContractService
{
    long Create(ContractInput input);
    void Update(long id, ContractInput input);
    void Delete(long id);
    long ImportFromOffer(long offerId);
    void SalesApprove(long contractId, long userId, string userName);
    void ChiefApprove(long contractId, long userId, string userName);
    void ProductionApprove(long contractId, long userId, string userName);
    PageOutput<ContractOutput> GetList(ContractQueryInput input);
    ContractOutput GetById(long id);
}
