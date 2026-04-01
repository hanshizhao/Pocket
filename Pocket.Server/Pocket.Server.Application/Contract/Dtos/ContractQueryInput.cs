namespace Pocket.Server.Application.Contract.Dtos;

public class ContractQueryInput
{
    public int PageNumber { get; set; } = 1;

    public int PageSize { get; set; } = 20;

    public int? Status { get; set; }

    public string Keyword { get; set; }
}
