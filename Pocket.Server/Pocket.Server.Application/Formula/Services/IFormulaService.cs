using Pocket.Server.Application.Formula.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Formula.Services;

/// <summary>
/// 处方服务接口 — CRUD + 用量计算 + 导入模板 + 投入生产 + 工艺执行单
/// </summary>
public interface IFormulaService
{
    long Create(FormulaInput input);
    void Update(long id, FormulaInput input);
    void Delete(long id);
    long Import(long sourceId, long targetColorId);
    void Complete(long id);
    void MarkAsUsed(long id);
    PageOutput<FormulaOutput> GetList(FormulaQueryInput input);
    FormulaOutput GetById(long id);
    void SaveExecutionSheet(long formulaId, ProcessExecutionSheetInput input);
}
