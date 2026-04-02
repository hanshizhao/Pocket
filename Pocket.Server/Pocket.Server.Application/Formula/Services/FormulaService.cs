using Pocket.Server.Application.Formula.Dtos;
using Pocket.Server.Core.Models;
using Pocket.Server.EntityFramework.Core;
using FormulaEntity = Pocket.Server.EntityFramework.Core.Entities.Formula;
using FormulaDyeEntity = Pocket.Server.EntityFramework.Core.Entities.FormulaDye;
using FormulaAuxiliaryEntity = Pocket.Server.EntityFramework.Core.Entities.FormulaAuxiliary;
using ProcessExecutionSheetEntity = Pocket.Server.EntityFramework.Core.Entities.ProcessExecutionSheet;
using ContractColorEntity = Pocket.Server.EntityFramework.Core.Entities.ContractColor;
using ContractEntity = Pocket.Server.EntityFramework.Core.Entities.Contract;
using MaterialEntity = Pocket.Server.EntityFramework.Core.Entities.Material;

namespace Pocket.Server.Application.Formula.Services;

/// <summary>
/// 处方服务实现 — CRUD + 用量计算 + 导入模板 + 投入生产 + 工艺执行单
/// </summary>
public class FormulaService : IFormulaService, IScoped
{
    private readonly IRepository<FormulaEntity> _formulaRepository;
    private readonly IRepository<FormulaDyeEntity> _dyeRepository;
    private readonly IRepository<FormulaAuxiliaryEntity> _auxiliaryRepository;
    private readonly IRepository<ProcessExecutionSheetEntity> _executionSheetRepository;
    private readonly IRepository<ContractColorEntity> _colorRepository;
    private readonly IRepository<ContractEntity> _contractRepository;
    private readonly IRepository<MaterialEntity> _materialRepository;
    private readonly DefaultDbContext _dbContext;

    public FormulaService(
        IRepository<FormulaEntity> formulaRepository,
        IRepository<FormulaDyeEntity> dyeRepository,
        IRepository<FormulaAuxiliaryEntity> auxiliaryRepository,
        IRepository<ProcessExecutionSheetEntity> executionSheetRepository,
        IRepository<ContractColorEntity> colorRepository,
        IRepository<ContractEntity> contractRepository,
        IRepository<MaterialEntity> materialRepository,
        DefaultDbContext dbContext)
    {
        _formulaRepository = formulaRepository;
        _dyeRepository = dyeRepository;
        _auxiliaryRepository = auxiliaryRepository;
        _executionSheetRepository = executionSheetRepository;
        _colorRepository = colorRepository;
        _contractRepository = contractRepository;
        _materialRepository = materialRepository;
        _dbContext = dbContext;
    }

    public long Create(FormulaInput input)
    {
        ValidateInput(input);

        // 获取色位信息并校验合同已审核
        var color = _colorRepository.AsQueryable(false)
            .Include(c => c.Contract)
            .FirstOrDefault(c => c.Id == input.ColorId);

        if (color == null)
            throw Oops.Oh("色位不存在");
        if (color.Contract == null || color.Contract.Status != 3)
            throw Oops.Oh("只有生产已审核的合同才能创建处方");

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            var formula = MapToEntity(input, color);
            _formulaRepository.Insert(formula);
            _dbContext.SaveChanges();

            // 保存染料明细（含用量计算）
            foreach (var dyeInput in input.Dyes ?? [])
            {
                var dye = CreateDyeEntity(formula.Id, input.Type, input.Volume, dyeInput);
                _dyeRepository.Insert(dye);
            }

            // 保存化助料明细
            foreach (var auxInput in input.Auxiliaries ?? [])
            {
                var auxiliary = new FormulaAuxiliaryEntity
                {
                    FormulaId = formula.Id,
                    MaterialId = auxInput.MaterialId,
                    Usage = auxInput.Usage
                };
                _auxiliaryRepository.Insert(auxiliary);
            }

            _dbContext.SaveChanges();
            transaction.Commit();
            return formula.Id;
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public void Update(long id, FormulaInput input)
    {
        ValidateInput(input);

        var formula = GetFormulaOrThrow(id);
        if (formula.Status == 2)
            throw Oops.Oh("已投入生产的处方不能修改");

        // 不允许修改关联色位
        if (input.ColorId != formula.ColorId)
            throw Oops.Oh("不允许修改处方关联的色位");

        // 更新处方基本信息
        ApplyInputToEntity(formula, input);
        _formulaRepository.Update(formula);

        // 更新染料明细：先删后增
        var existingDyes = _dyeRepository.AsQueryable(false).Where(d => d.FormulaId == id).ToList();
        foreach (var dye in existingDyes)
            _dyeRepository.Delete(dye);

        foreach (var dyeInput in input.Dyes ?? [])
        {
            var dye = CreateDyeEntity(id, input.Type, input.Volume, dyeInput);
            _dyeRepository.Insert(dye);
        }

        // 更新化助料明细：先删后增
        var existingAuxiliaries = _auxiliaryRepository.AsQueryable(false).Where(a => a.FormulaId == id).ToList();
        foreach (var aux in existingAuxiliaries)
            _auxiliaryRepository.Delete(aux);

        foreach (var auxInput in input.Auxiliaries ?? [])
        {
            var auxiliary = new FormulaAuxiliaryEntity
            {
                FormulaId = id,
                MaterialId = auxInput.MaterialId,
                Usage = auxInput.Usage
            };
            _auxiliaryRepository.Insert(auxiliary);
        }

        _dbContext.SaveChanges();
    }

    public void Delete(long id)
    {
        var formula = GetFormulaOrThrow(id);
        if (formula.Status != 0)
            throw Oops.Oh("只有未完成状态的处方才能删除");

        // 检查是否已关联工艺执行单
        var hasExecutionSheet = _executionSheetRepository.AsQueryable(false)
            .Any(e => e.FormulaId == id);
        if (hasExecutionSheet)
            throw Oops.Oh("该处方已关联工艺执行单，无法删除");

        // 软删除：保留数据，仅标记 IsDeleted
        formula.IsDeleted = true;
        _formulaRepository.Update(formula);
        _dbContext.SaveChanges();
    }

    public long Import(long sourceId, long targetColorId)
    {
        var sourceFormula = _formulaRepository.AsQueryable(false)
            .Include(f => f.Dyes)
            .Include(f => f.Auxiliaries)
            .FirstOrDefault(f => f.Id == sourceId);

        if (sourceFormula == null)
            throw Oops.Oh("源处方不存在");

        // 校验目标色位的合同已审核
        var targetColor = _colorRepository.AsQueryable(false)
            .Include(c => c.Contract)
            .FirstOrDefault(c => c.Id == targetColorId);

        if (targetColor == null)
            throw Oops.Oh("目标色位不存在");
        if (targetColor.Contract == null || targetColor.Contract.Status != 3)
            throw Oops.Oh("只有生产已审核的合同才能导入处方模板");

        // 创建新处方（复制源处方工艺参数）
        var newFormula = new FormulaEntity
        {
            ColorId = targetColorId,
            OrderNo = targetColor.Contract.OrderNo,
            Customer = targetColor.Contract.CustomerName,
            Spec = targetColor.Contract.Spec,
            Shade = targetColor.Name,
            LightSource = targetColor.Contract.ColorLightSource,
            Type = sourceFormula.Type,
            Volume = sourceFormula.Volume,
            SemiContinuous = sourceFormula.SemiContinuous,
            LevelingAgentTime = sourceFormula.LevelingAgentTime,
            MotherAlkali = sourceFormula.MotherAlkali,
            InsurancePowder = sourceFormula.InsurancePowder,
            FluePowder = sourceFormula.FluePowder,
            Catalyst = sourceFormula.Catalyst,
            FixingAgentTime = sourceFormula.FixingAgentTime,
            AntiWrinkle = sourceFormula.AntiWrinkle,
            WhiteningAgent = sourceFormula.WhiteningAgent,
            SampleRemark = sourceFormula.SampleRemark,
            Rework = sourceFormula.Rework,
            SampleApproval = sourceFormula.SampleApproval,
            Status = 0
        };

        using var transaction = _dbContext.Database.BeginTransaction();
        try
        {
            _formulaRepository.Insert(newFormula);
            _dbContext.SaveChanges();

            // 复制染料明细
            foreach (var sourceDye in sourceFormula.Dyes ?? [])
            {
                var dye = CreateDyeEntity(newFormula.Id, sourceFormula.Type, sourceFormula.Volume,
                    new FormulaDyeInput
                    {
                        MaterialId = sourceDye.MaterialId,
                        Concentration = sourceDye.Concentration
                    });
                dye.OriginalConc = sourceDye.Concentration;
                _dyeRepository.Insert(dye);
            }

            // 复制化助料明细
            foreach (var sourceAux in sourceFormula.Auxiliaries ?? [])
            {
                var auxiliary = new FormulaAuxiliaryEntity
                {
                    FormulaId = newFormula.Id,
                    MaterialId = sourceAux.MaterialId,
                    Usage = sourceAux.Usage
                };
                _auxiliaryRepository.Insert(auxiliary);
            }

            _dbContext.SaveChanges();
            transaction.Commit();
            return newFormula.Id;
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public void Complete(long id)
    {
        var formula = GetFormulaOrThrow(id);
        if (formula.Status != 0)
            throw Oops.Oh($"只有未完成状态的处方才能标记为完成，当前状态：{GetStatusText(formula.Status)}");

        // 校验至少有一条染料或化助料明细
        var hasDyes = _dyeRepository.AsQueryable(false).Any(d => d.FormulaId == id);
        var hasAuxiliaries = _auxiliaryRepository.AsQueryable(false).Any(a => a.FormulaId == id);
        if (!hasDyes && !hasAuxiliaries)
            throw Oops.Oh("处方至少需要一条染料或化助料明细才能完成");

        formula.Status = 1;
        _formulaRepository.Update(formula);
        _dbContext.SaveChanges();
    }

    public void MarkAsUsed(long id)
    {
        var formula = GetFormulaOrThrow(id);
        if (formula.Status != 1)
            throw Oops.Oh($"只有已完成状态的处方才能投入生产，当前状态：{GetStatusText(formula.Status)}");

        formula.Status = 2;
        formula.PostDate = DateTimeOffset.Now;
        _formulaRepository.Update(formula);
        _dbContext.SaveChanges();
    }

    public PageOutput<FormulaOutput> GetList(FormulaQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);

        var query = _formulaRepository.AsQueryable(false)
            .Where(f => !f.IsDeleted);

        if (input.Status.HasValue)
            query = query.Where(f => f.Status == input.Status.Value);

        if (input.ColorId.HasValue)
            query = query.Where(f => f.ColorId == input.ColorId.Value);

        if (!string.IsNullOrWhiteSpace(input.Keyword))
            query = query.Where(f => f.OrderNo.Contains(input.Keyword)
                || f.Customer.Contains(input.Keyword)
                || f.Shade.Contains(input.Keyword));

        var total = query.Count();
        var formulas = query
            .OrderByDescending(f => f.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        var items = formulas.Select(MapToListOutput).ToList();

        return PageOutput<FormulaOutput>.Create(pageNumber, pageSize, total, items);
    }

    public FormulaOutput GetById(long id)
    {
        var formula = _formulaRepository.AsQueryable(false)
            .Include(f => f.ExecutionSheet)
            .FirstOrDefault(f => f.Id == id);

        if (formula == null)
            throw Oops.Oh("处方不存在");

        // 分开加载染料和化助料，避免 Material 查询过滤器导致 INNER JOIN 丢失记录
        var dyes = _dyeRepository.AsQueryable(false)
            .Where(d => d.FormulaId == id).ToList();
        var auxiliaries = _auxiliaryRepository.AsQueryable(false)
            .Where(a => a.FormulaId == id).ToList();

        // 收集所有需要的 MaterialId，一次性查询（绕过过滤器）
        var allMaterialIds = dyes.Select(d => d.MaterialId)
            .Concat(auxiliaries.Select(a => a.MaterialId))
            .Distinct().ToList();
        var materialNames = _materialRepository.AsQueryable(false)
            .Where(m => allMaterialIds.Contains(m.Id))
            .ToDictionary(m => m.Id, m => m.Name);

        return MapToDetailOutput(formula, dyes, auxiliaries, materialNames);
    }

    public void SaveExecutionSheet(long formulaId, ProcessExecutionSheetInput input)
    {
        var formula = GetFormulaOrThrow(formulaId);
        if (formula.Status < 1)
            throw Oops.Oh("只有已完成或已使用状态的处方才能创建工艺执行单");

        // 检查是否已存在工艺执行单
        var existing = _executionSheetRepository.AsQueryable(false)
            .FirstOrDefault(e => e.FormulaId == formulaId);

        if (existing != null)
        {
            // 更新
            existing.VacuumTemp = input.VacuumTemp;
            existing.PHValue = input.PHValue;
            existing.MaterialQty = input.MaterialQty;
            existing.CombinedQty = input.CombinedQty;
            existing.LiquidQty = input.LiquidQty;
            existing.PostTreat1 = input.PostTreat1;
            existing.PostTreat2 = input.PostTreat2;
            existing.PostTreat3 = input.PostTreat3;
            existing.EmptyMethod = input.EmptyMethod;
            existing.Level = input.Level;
            existing.WaterPressure = input.WaterPressure;
            existing.OperatorName = input.OperatorName;
            existing.OperationDate = input.OperationDate;
            _executionSheetRepository.Update(existing);
        }
        else
        {
            // 新建
            var sheet = new ProcessExecutionSheetEntity
            {
                FormulaId = formulaId,
                VacuumTemp = input.VacuumTemp,
                PHValue = input.PHValue,
                MaterialQty = input.MaterialQty,
                CombinedQty = input.CombinedQty,
                LiquidQty = input.LiquidQty,
                PostTreat1 = input.PostTreat1,
                PostTreat2 = input.PostTreat2,
                PostTreat3 = input.PostTreat3,
                EmptyMethod = input.EmptyMethod,
                Level = input.Level,
                WaterPressure = input.WaterPressure,
                OperatorName = input.OperatorName,
                OperationDate = input.OperationDate
            };
            _executionSheetRepository.Insert(sheet);
        }

        _dbContext.SaveChanges();
    }

    #region Private Methods

    private void ValidateInput(FormulaInput input)
    {
        if (input.ColorId <= 0)
            throw Oops.Oh("请选择色位");
        if (input.Type < 0 || input.Type > 2)
            throw Oops.Oh("处方类型无效");
        if (input.Type == 0 && (!input.Volume.HasValue || input.Volume.Value <= 0))
            throw Oops.Oh("轧染类型必须填写毫升数");

        // 校验染料明细
        if (input.Dyes != null)
        {
            foreach (var dye in input.Dyes)
            {
                if (dye.MaterialId <= 0)
                    throw Oops.Oh("染料明细中存在无效的物料");
                if (dye.Concentration < 0)
                    throw Oops.Oh("染料浓度不能为负数");
            }
        }

        // 校验化助料明细
        if (input.Auxiliaries != null)
        {
            foreach (var aux in input.Auxiliaries)
            {
                if (aux.MaterialId <= 0)
                    throw Oops.Oh("化助料明细中存在无效的物料");
                if (aux.Usage < 0)
                    throw Oops.Oh("化助料用量不能为负数");
            }
        }
    }

    private FormulaEntity GetFormulaOrThrow(long id)
    {
        var formula = _formulaRepository.AsQueryable(false).FirstOrDefault(f => f.Id == id);
        if (formula == null)
            throw Oops.Oh("处方不存在");
        if (formula.IsDeleted)
            throw Oops.Oh("处方不存在");
        return formula;
    }

    /// <summary>
    /// 创建染料明细实体（含用量自动计算）
    /// 轧染：用量 = 浓度 × (毫升数 / 1000)
    /// 卷染/溢流：用量 = 浓度
    /// </summary>
    private FormulaDyeEntity CreateDyeEntity(long formulaId, int type, decimal? volume, FormulaDyeInput dyeInput)
    {
        decimal usage;
        if (type == 0 && volume.HasValue)
        {
            // 轧染：用量 = 浓度 × (毫升数 / 1000)
            usage = dyeInput.Concentration * (volume.Value / 1000m);
        }
        else
        {
            // 卷染/溢流：直接使用浓度值作为用量
            usage = dyeInput.Concentration;
        }

        return new FormulaDyeEntity
        {
            FormulaId = formulaId,
            MaterialId = dyeInput.MaterialId,
            Concentration = dyeInput.Concentration,
            Usage = usage
        };
    }

    private FormulaEntity MapToEntity(FormulaInput input, ContractColorEntity color)
    {
        return new FormulaEntity
        {
            ColorId = input.ColorId,
            OrderNo = color.Contract?.OrderNo ?? "",
            Customer = color.Contract?.CustomerName ?? "",
            Spec = color.Contract?.Spec ?? "",
            Shade = color.Name,
            LightSource = color.Contract?.ColorLightSource ?? "",
            Type = input.Type,
            Volume = input.Volume,
            SemiContinuous = input.SemiContinuous,
            LevelingAgentTime = input.LevelingAgentTime,
            MotherAlkali = input.MotherAlkali,
            InsurancePowder = input.InsurancePowder,
            FluePowder = input.FluePowder,
            Catalyst = input.Catalyst,
            FixingAgentTime = input.FixingAgentTime,
            AntiWrinkle = input.AntiWrinkle,
            WhiteningAgent = input.WhiteningAgent,
            SampleRemark = input.SampleRemark,
            Rework = input.Rework,
            SampleApproval = input.SampleApproval,
            Status = 0
        };
    }

    private static void ApplyInputToEntity(FormulaEntity entity, FormulaInput input)
    {
        entity.Type = input.Type;
        entity.Volume = input.Volume;
        entity.SemiContinuous = input.SemiContinuous;
        entity.LevelingAgentTime = input.LevelingAgentTime;
        entity.MotherAlkali = input.MotherAlkali;
        entity.InsurancePowder = input.InsurancePowder;
        entity.FluePowder = input.FluePowder;
        entity.Catalyst = input.Catalyst;
        entity.FixingAgentTime = input.FixingAgentTime;
        entity.AntiWrinkle = input.AntiWrinkle;
        entity.WhiteningAgent = input.WhiteningAgent;
        entity.SampleRemark = input.SampleRemark;
        entity.Rework = input.Rework;
        entity.SampleApproval = input.SampleApproval;
    }

    private static string GetStatusText(int status) => status switch
    {
        0 => "未完成",
        1 => "已完成",
        2 => "已使用",
        _ => "未知"
    };

    private static string GetTypeText(int type) => type switch
    {
        0 => "轧染",
        1 => "卷染",
        2 => "溢流",
        _ => "未知"
    };

    private static FormulaOutput MapToListOutput(FormulaEntity f) => new()
    {
        Id = f.Id,
        ColorId = f.ColorId,
        ColorName = f.Shade,
        OrderNo = f.OrderNo,
        Customer = f.Customer,
        Spec = f.Spec,
        Shade = f.Shade,
        Type = f.Type,
        TypeText = GetTypeText(f.Type),
        Volume = f.Volume,
        Status = f.Status,
        StatusText = GetStatusText(f.Status),
        PostDate = f.PostDate,
        CreatedTime = f.CreatedTime.DateTime
    };

    private static FormulaOutput MapToDetailOutput(
        FormulaEntity f,
        List<FormulaDyeEntity> dyes,
        List<FormulaAuxiliaryEntity> auxiliaries,
        Dictionary<long, string> materialNames) => new()
    {
        Id = f.Id,
        ColorId = f.ColorId,
        ColorName = f.Shade,
        OrderNo = f.OrderNo,
        Customer = f.Customer,
        Spec = f.Spec,
        Shade = f.Shade,
        LightSource = f.LightSource,
        BatchCount = f.BatchCount,
        GreyFabric = f.GreyFabric,
        Equipment = f.Equipment,
        Speed = f.Speed,
        Type = f.Type,
        TypeText = GetTypeText(f.Type),
        Volume = f.Volume,
        SemiContinuous = f.SemiContinuous,
        LevelingAgentTime = f.LevelingAgentTime,
        MotherAlkali = f.MotherAlkali,
        InsurancePowder = f.InsurancePowder,
        FluePowder = f.FluePowder,
        Catalyst = f.Catalyst,
        FixingAgentTime = f.FixingAgentTime,
        AntiWrinkle = f.AntiWrinkle,
        WhiteningAgent = f.WhiteningAgent,
        SampleRemark = f.SampleRemark,
        Rework = f.Rework,
        SampleApproval = f.SampleApproval,
        Status = f.Status,
        StatusText = GetStatusText(f.Status),
        PostDate = f.PostDate,
        CreatedTime = f.CreatedTime.DateTime,
        Dyes = dyes?.Select(d => new FormulaDyeOutput
        {
            Id = d.Id,
            MaterialId = d.MaterialId,
            MaterialName = materialNames.GetValueOrDefault(d.MaterialId, ""),
            Usage = d.Usage,
            Concentration = d.Concentration,
            OriginalConc = d.OriginalConc
        }).ToList() ?? [],
        Auxiliaries = auxiliaries?.Select(a => new FormulaAuxiliaryOutput
        {
            Id = a.Id,
            MaterialId = a.MaterialId,
            MaterialName = materialNames.GetValueOrDefault(a.MaterialId, ""),
            Usage = a.Usage
        }).ToList() ?? [],
        ExecutionSheet = f.ExecutionSheet != null ? new ProcessExecutionSheetOutput
        {
            Id = f.ExecutionSheet.Id,
            VacuumTemp = f.ExecutionSheet.VacuumTemp,
            PHValue = f.ExecutionSheet.PHValue,
            MaterialQty = f.ExecutionSheet.MaterialQty,
            CombinedQty = f.ExecutionSheet.CombinedQty,
            LiquidQty = f.ExecutionSheet.LiquidQty,
            PostTreat1 = f.ExecutionSheet.PostTreat1,
            PostTreat2 = f.ExecutionSheet.PostTreat2,
            PostTreat3 = f.ExecutionSheet.PostTreat3,
            EmptyMethod = f.ExecutionSheet.EmptyMethod,
            Level = f.ExecutionSheet.Level,
            WaterPressure = f.ExecutionSheet.WaterPressure,
            OperatorName = f.ExecutionSheet.OperatorName,
            OperationDate = f.ExecutionSheet.OperationDate
        } : null
    };

    #endregion
}
