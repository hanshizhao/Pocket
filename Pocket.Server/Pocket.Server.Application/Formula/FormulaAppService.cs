using Pocket.Server.Application.Formula.Dtos;
using Pocket.Server.Application.Formula.Services;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Formula;

/// <summary>
/// 处方管理 API 服务
/// </summary>
public class FormulaAppService : IDynamicApiController
{
    private readonly IFormulaService _formulaService;

    public FormulaAppService(IFormulaService formulaService)
    {
        _formulaService = formulaService;
    }

    [Authorize]
    public PageOutput<FormulaOutput> GetList([FromQuery] FormulaQueryInput input)
    {
        return _formulaService.GetList(input);
    }

    [Authorize]
    public FormulaOutput GetById([FromQuery] long id)
    {
        return _formulaService.GetById(id);
    }

    [Authorize]
    [HttpPost("post")]
    public long Post(FormulaInput input)
    {
        return _formulaService.Create(input);
    }

    [Authorize]
    [HttpPut("put")]
    public void Put([FromQuery] long id, FormulaInput input)
    {
        _formulaService.Update(id, input);
    }

    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _formulaService.Delete(id);
    }

    [Authorize]
    [HttpPost("import/{sourceId}")]
    public long Import(long sourceId, [FromQuery] long targetColorId)
    {
        return _formulaService.Import(sourceId, targetColorId);
    }

    [Authorize]
    [HttpPut("use")]
    public void Use([FromQuery] long id)
    {
        _formulaService.MarkAsUsed(id);
    }

    [Authorize]
    [HttpPut("complete")]
    public void Complete([FromQuery] long id)
    {
        _formulaService.Complete(id);
    }

    [Authorize]
    [HttpPut("execution-sheet")]
    public void ExecutionSheet([FromQuery] long formulaId, ProcessExecutionSheetInput input)
    {
        _formulaService.SaveExecutionSheet(formulaId, input);
    }
}
