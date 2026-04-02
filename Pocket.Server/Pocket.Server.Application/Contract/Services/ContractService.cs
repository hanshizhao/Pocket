using Pocket.Server.Application.Contract.Dtos;
using Pocket.Server.Core.Models;
using Pocket.Server.EntityFramework.Core;
using ContractEntity = Pocket.Server.EntityFramework.Core.Entities.Contract;
using ContractColorEntity = Pocket.Server.EntityFramework.Core.Entities.ContractColor;
using OfferEntity = Pocket.Server.EntityFramework.Core.Entities.Offer;

namespace Pocket.Server.Application.Contract.Services;

/// <summary>
/// 合同服务实现 — CRUD + 从报价导入 + 3 步审核
/// </summary>
public class ContractService : IContractService, IScoped
{
    private readonly IRepository<ContractEntity> _contractRepository;
    private readonly IRepository<ContractColorEntity> _colorRepository;
    private readonly IRepository<OfferEntity> _offerRepository;
    private readonly DefaultDbContext _dbContext;

    public ContractService(
        IRepository<ContractEntity> contractRepository,
        IRepository<ContractColorEntity> colorRepository,
        IRepository<OfferEntity> offerRepository,
        DefaultDbContext dbContext)
    {
        _contractRepository = contractRepository;
        _colorRepository = colorRepository;
        _offerRepository = offerRepository;
        _dbContext = dbContext;
    }

    public long Create(ContractInput input)
    {
        ValidateInput(input);

        if (_contractRepository.AsQueryable(false).Any(c => c.OrderNo == input.OrderNo && !c.IsDeleted))
            throw Oops.Oh("订单编号已存在");

        var contract = MapToEntity(input);
        _contractRepository.Insert(contract);
        _dbContext.SaveChanges();
        return contract.Id;
    }

    public void Update(long id, ContractInput input)
    {
        ValidateInput(input);

        var contract = GetContractOrThrow(id);
        if (contract.Status != 0)
            throw Oops.Oh("只有未审核状态的合同才能修改");

        if (_contractRepository.AsQueryable(false).Any(c => c.OrderNo == input.OrderNo && c.Id != id && !c.IsDeleted))
            throw Oops.Oh("订单编号已存在");

        ApplyInputToEntity(contract, input);
        _contractRepository.Update(contract);

        // 更新颜色明细：先删后增
        var existingColors = _colorRepository.AsQueryable(false).Where(cc => cc.ContractId == id).ToList();
        foreach (var color in existingColors)
            _colorRepository.Delete(color);

        foreach (var colorInput in input.Colors ?? [])
        {
            var color = new ContractColorEntity
            {
                ContractId = id,
                Name = colorInput.Name,
                Assessment = colorInput.Assessment,
                DemandQty = colorInput.DemandQty,
                InputQty = colorInput.InputQty,
                PreQuotePrice = colorInput.PreQuotePrice,
                OrderPrice = colorInput.OrderPrice
            };
            _colorRepository.Insert(color);
        }

        _dbContext.SaveChanges();
    }

    public void Delete(long id)
    {
        var contract = GetContractOrThrow(id);
        if (contract.Status != 0)
            throw Oops.Oh("只有未审核状态的合同才能删除");

        contract.IsDeleted = true;
        _contractRepository.Update(contract);
        _dbContext.SaveChanges();
    }

    public long ImportFromOffer(long offerId)
    {
        var offer = _offerRepository.AsQueryable(false)
            .Include(o => o.Items)
            .FirstOrDefault(o => o.Id == offerId);

        if (offer == null)
            throw Oops.Oh("报价单不存在");
        if (offer.Status != 5)
            throw Oops.Oh("只能导入已完成的报价单（状态为已完成）");

        if (_contractRepository.AsQueryable(false).Any(c => c.OrderNo == offer.OrderNo && !c.IsDeleted))
            throw Oops.Oh($"订单编号 {offer.OrderNo} 对应的合同已存在");

        var contract = new ContractEntity
        {
            CustomerOrderNo = offer.OrderNo,
            OrderNo = offer.OrderNo,
            CustomerName = offer.CustomerName,
            ColorLightSource = offer.LightSource,
            Status = 0,
            Colors = offer.Items.Select(i => new ContractColorEntity
            {
                Name = i.ColorName,
                Assessment = i.ColorSpec,
                PreQuotePrice = i.SalerPrice ?? i.LabPrice
            }).ToList()
        };

        _contractRepository.Insert(contract);
        _dbContext.SaveChanges();
        return contract.Id;
    }

    public void SalesApprove(long contractId, long userId, string userName)
    {
        var contract = GetContractOrThrow(contractId);
        if (contract.Status != 0)
            throw Oops.Oh($"当前状态不允许销售审核，期望状态：未审核(0)，当前状态：{GetStatusText(contract.Status)}");

        contract.Status = 1;
        contract.SalesApproveUserId = userId;
        contract.SalesApproveUser = userName;
        contract.SalesApproveTime = DateTimeOffset.Now;
        _contractRepository.Update(contract);
        _dbContext.SaveChanges();
    }

    public void ChiefApprove(long contractId, long userId, string userName)
    {
        var contract = GetContractOrThrow(contractId);
        if (contract.Status != 1)
            throw Oops.Oh($"当前状态不允许总工审核，期望状态：销售已审核(1)，当前状态：{GetStatusText(contract.Status)}");

        contract.Status = 2;
        contract.ChiefApproveUserId = userId;
        contract.ChiefApproveUser = userName;
        contract.ChiefApproveTime = DateTimeOffset.Now;
        _contractRepository.Update(contract);
        _dbContext.SaveChanges();
    }

    public void ProductionApprove(long contractId, long userId, string userName)
    {
        var contract = GetContractOrThrow(contractId);
        if (contract.Status != 2)
            throw Oops.Oh($"当前状态不允许生产审核，期望状态：总工已审核(2)，当前状态：{GetStatusText(contract.Status)}");

        contract.Status = 3;
        contract.ProductionApproveUserId = userId;
        contract.ProductionApproveUser = userName;
        contract.ProductionApproveTime = DateTimeOffset.Now;
        _contractRepository.Update(contract);
        _dbContext.SaveChanges();
    }

    public PageOutput<ContractOutput> GetList(ContractQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);

        var query = _contractRepository.AsQueryable(false);

        if (input.Status.HasValue)
            query = query.Where(c => c.Status == input.Status.Value);

        if (!string.IsNullOrWhiteSpace(input.Keyword))
            query = query.Where(c => c.OrderNo.Contains(input.Keyword) || c.CustomerName.Contains(input.Keyword));

        var total = query.Count();
        var contracts = query
            .Include(c => c.Colors)
            .OrderByDescending(c => c.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        var items = contracts.Select(MapToListOutput).ToList();

        return PageOutput<ContractOutput>.Create(pageNumber, pageSize, total, items);
    }

    public ContractOutput GetById(long id)
    {
        var contract = _contractRepository
            .AsQueryable(false)
            .Include(c => c.Colors)
            .FirstOrDefault(c => c.Id == id);

        if (contract == null)
            throw Oops.Oh("合同不存在");

        return MapToDetailOutput(contract);
    }

    private void ValidateInput(ContractInput input)
    {
        if (string.IsNullOrWhiteSpace(input.OrderNo))
            throw Oops.Oh("订单编号不能为空");
        if (string.IsNullOrWhiteSpace(input.CustomerName))
            throw Oops.Oh("客户名称不能为空");
        if (input.OrderNo.Length > 50)
            throw Oops.Oh("订单编号长度不能超过50个字符");
        if (input.CustomerName.Length > 100)
            throw Oops.Oh("客户名称长度不能超过100个字符");
    }

    private ContractEntity GetContractOrThrow(long id)
    {
        var contract = _contractRepository.AsQueryable(false).FirstOrDefault(c => c.Id == id);
        if (contract == null)
            throw Oops.Oh("合同不存在");
        return contract;
    }

    private static ContractEntity MapToEntity(ContractInput input) => new()
    {
        CustomerOrderNo = input.CustomerOrderNo,
        OrderNo = input.OrderNo,
        CustomerName = input.CustomerName,
        DeliveryDate = input.DeliveryDate,
        OrderType = input.OrderType,
        Saler = input.Saler,
        Spec = input.Spec,
        GreyFabricOrigin = input.GreyFabricOrigin,
        GreyFabricWeight = input.GreyFabricWeight,
        FinishedWeight = input.FinishedWeight,
        GreyInputQty = input.GreyInputQty,
        FinishedPackageQty = input.FinishedPackageQty,
        SafetyStandard = input.SafetyStandard,
        DyeingProcess = input.DyeingProcess,
        FinishedWidth = input.FinishedWidth,
        ColorLightSource = input.ColorLightSource,
        BreakingStrength = input.BreakingStrength,
        TearStrength = input.TearStrength,
        WashFastness = input.WashFastness,
        Shrinkage = input.Shrinkage,
        Rubbing = input.Rubbing,
        Drying = input.Drying,
        PHValue = input.PHValue,
        EdgeDiff = input.EdgeDiff,
        PackageMethod = input.PackageMethod,
        PaperTubeThickness = input.PaperTubeThickness,
        TubeInnerDiameter = input.TubeInnerDiameter,
        PlasticFilm = input.PlasticFilm,
        PackageRollQty = input.PackageRollQty,
        MarkContent = input.MarkContent,
        MarkAttachment = input.MarkAttachment,
        LabelInfo = input.LabelInfo,
        CutGrade = input.CutGrade,
        Remark = input.Remark,
        Status = 0,
        Colors = (input.Colors ?? []).Select(c => new ContractColorEntity
        {
            Name = c.Name,
            Assessment = c.Assessment,
            DemandQty = c.DemandQty,
            InputQty = c.InputQty,
            PreQuotePrice = c.PreQuotePrice,
            OrderPrice = c.OrderPrice
        }).ToList()
    };

    private static void ApplyInputToEntity(ContractEntity entity, ContractInput input)
    {
        entity.CustomerOrderNo = input.CustomerOrderNo;
        entity.OrderNo = input.OrderNo;
        entity.CustomerName = input.CustomerName;
        entity.DeliveryDate = input.DeliveryDate;
        entity.OrderType = input.OrderType;
        entity.Saler = input.Saler;
        entity.Spec = input.Spec;
        entity.GreyFabricOrigin = input.GreyFabricOrigin;
        entity.GreyFabricWeight = input.GreyFabricWeight;
        entity.FinishedWeight = input.FinishedWeight;
        entity.GreyInputQty = input.GreyInputQty;
        entity.FinishedPackageQty = input.FinishedPackageQty;
        entity.SafetyStandard = input.SafetyStandard;
        entity.DyeingProcess = input.DyeingProcess;
        entity.FinishedWidth = input.FinishedWidth;
        entity.ColorLightSource = input.ColorLightSource;
        entity.BreakingStrength = input.BreakingStrength;
        entity.TearStrength = input.TearStrength;
        entity.WashFastness = input.WashFastness;
        entity.Shrinkage = input.Shrinkage;
        entity.Rubbing = input.Rubbing;
        entity.Drying = input.Drying;
        entity.PHValue = input.PHValue;
        entity.EdgeDiff = input.EdgeDiff;
        entity.PackageMethod = input.PackageMethod;
        entity.PaperTubeThickness = input.PaperTubeThickness;
        entity.TubeInnerDiameter = input.TubeInnerDiameter;
        entity.PlasticFilm = input.PlasticFilm;
        entity.PackageRollQty = input.PackageRollQty;
        entity.MarkContent = input.MarkContent;
        entity.MarkAttachment = input.MarkAttachment;
        entity.LabelInfo = input.LabelInfo;
        entity.CutGrade = input.CutGrade;
        entity.Remark = input.Remark;
    }

    private static string GetStatusText(int status) => status switch
    {
        0 => "未审核",
        1 => "销售已审核",
        2 => "总工已审核",
        3 => "生产已审核",
        _ => "未知"
    };

    private static ContractOutput MapToListOutput(ContractEntity c) => new()
    {
        Id = c.Id,
        CustomerOrderNo = c.CustomerOrderNo,
        OrderNo = c.OrderNo,
        CustomerName = c.CustomerName,
        DeliveryDate = c.DeliveryDate,
        OrderType = c.OrderType,
        Saler = c.Saler,
        Status = c.Status,
        StatusText = GetStatusText(c.Status),
        SalesApproveUserId = c.SalesApproveUserId,
        SalesApproveUser = c.SalesApproveUser,
        SalesApproveTime = c.SalesApproveTime?.DateTime,
        ChiefApproveUserId = c.ChiefApproveUserId,
        ChiefApproveUser = c.ChiefApproveUser,
        ChiefApproveTime = c.ChiefApproveTime?.DateTime,
        ProductionApproveUserId = c.ProductionApproveUserId,
        ProductionApproveUser = c.ProductionApproveUser,
        ProductionApproveTime = c.ProductionApproveTime?.DateTime,
        CreatedTime = c.CreatedTime.DateTime,
        Colors = c.Colors?.Select(cc => new ContractColorOutput
        {
            Id = cc.Id,
            ContractId = cc.ContractId,
            Name = cc.Name,
            Assessment = cc.Assessment,
            DemandQty = cc.DemandQty,
            InputQty = cc.InputQty,
            PreQuotePrice = cc.PreQuotePrice,
            OrderPrice = cc.OrderPrice,
            CumulativeTotal = cc.CumulativeTotal,
            CumulativeFirstGrade = cc.CumulativeFirstGrade,
            Cost = cc.Cost,
            OtherCost = cc.OtherCost,
            CompletionStatus = cc.CompletionStatus
        }).ToList() ?? []
    };

    private static ContractOutput MapToDetailOutput(ContractEntity c) => new()
    {
        Id = c.Id,
        CustomerOrderNo = c.CustomerOrderNo,
        OrderNo = c.OrderNo,
        CustomerName = c.CustomerName,
        DeliveryDate = c.DeliveryDate,
        OrderType = c.OrderType,
        Saler = c.Saler,
        Spec = c.Spec,
        GreyFabricOrigin = c.GreyFabricOrigin,
        GreyFabricWeight = c.GreyFabricWeight,
        FinishedWeight = c.FinishedWeight,
        GreyInputQty = c.GreyInputQty,
        FinishedPackageQty = c.FinishedPackageQty,
        SafetyStandard = c.SafetyStandard,
        DyeingProcess = c.DyeingProcess,
        FinishedWidth = c.FinishedWidth,
        ColorLightSource = c.ColorLightSource,
        BreakingStrength = c.BreakingStrength,
        TearStrength = c.TearStrength,
        WashFastness = c.WashFastness,
        Shrinkage = c.Shrinkage,
        Rubbing = c.Rubbing,
        Drying = c.Drying,
        PHValue = c.PHValue,
        EdgeDiff = c.EdgeDiff,
        PackageMethod = c.PackageMethod,
        PaperTubeThickness = c.PaperTubeThickness,
        TubeInnerDiameter = c.TubeInnerDiameter,
        PlasticFilm = c.PlasticFilm,
        PackageRollQty = c.PackageRollQty,
        MarkContent = c.MarkContent,
        MarkAttachment = c.MarkAttachment,
        LabelInfo = c.LabelInfo,
        CutGrade = c.CutGrade,
        Remark = c.Remark,
        Status = c.Status,
        StatusText = GetStatusText(c.Status),
        SalesApproveUserId = c.SalesApproveUserId,
        SalesApproveUser = c.SalesApproveUser,
        SalesApproveTime = c.SalesApproveTime?.DateTime,
        ChiefApproveUserId = c.ChiefApproveUserId,
        ChiefApproveUser = c.ChiefApproveUser,
        ChiefApproveTime = c.ChiefApproveTime?.DateTime,
        ProductionApproveUserId = c.ProductionApproveUserId,
        ProductionApproveUser = c.ProductionApproveUser,
        ProductionApproveTime = c.ProductionApproveTime?.DateTime,
        CreatedTime = c.CreatedTime.DateTime,
        Colors = c.Colors?.Select(cc => new ContractColorOutput
        {
            Id = cc.Id,
            ContractId = cc.ContractId,
            Name = cc.Name,
            Assessment = cc.Assessment,
            DemandQty = cc.DemandQty,
            InputQty = cc.InputQty,
            PreQuotePrice = cc.PreQuotePrice,
            OrderPrice = cc.OrderPrice,
            CumulativeTotal = cc.CumulativeTotal,
            CumulativeFirstGrade = cc.CumulativeFirstGrade,
            Cost = cc.Cost,
            OtherCost = cc.OtherCost,
            CompletionStatus = cc.CompletionStatus
        }).ToList() ?? []
    };
}
