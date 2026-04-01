using Pocket.Server.Application.Offer.Dtos;
using Pocket.Server.Core.Models;
using Pocket.Server.EntityFramework.Core;
using OfferEntity = Pocket.Server.EntityFramework.Core.Entities.Offer;
using OfferItemEntity = Pocket.Server.EntityFramework.Core.Entities.OfferItem;
using OfferCommentEntity = Pocket.Server.EntityFramework.Core.Entities.OfferComment;

namespace Pocket.Server.Application.Offer.Services;

/// <summary>
/// 报价单服务实现 — 6 步审批状态机
/// </summary>
public class OfferService : IOfferService, IScoped
{
    private readonly IRepository<OfferEntity> _offerRepository;
    private readonly IRepository<OfferItemEntity> _itemRepository;
    private readonly IRepository<OfferCommentEntity> _commentRepository;
    private readonly DefaultDbContext _dbContext;

    public OfferService(
        IRepository<OfferEntity> offerRepository,
        IRepository<OfferItemEntity> itemRepository,
        IRepository<OfferCommentEntity> commentRepository,
        DefaultDbContext dbContext)
    {
        _offerRepository = offerRepository;
        _itemRepository = itemRepository;
        _commentRepository = commentRepository;
        _dbContext = dbContext;
    }

    public long Create(OfferCreateInput input)
    {
        if (string.IsNullOrWhiteSpace(input.OrderNo))
            throw Oops.Oh("订单编号不能为空");
        if (string.IsNullOrWhiteSpace(input.CustomerName))
            throw Oops.Oh("客户名称不能为空");
        if (input.OrderNo.Length > 50)
            throw Oops.Oh("订单编号长度不能超过50个字符");
        if (input.CustomerName.Length > 100)
            throw Oops.Oh("客户名称长度不能超过100个字符");
        if (input.Items == null || input.Items.Count == 0)
            throw Oops.Oh("报价明细不能为空");

        if (_offerRepository.AsQueryable(false).Any(o => o.OrderNo == input.OrderNo && !o.IsDeleted))
            throw Oops.Oh("订单编号已存在");

        var offer = new OfferEntity
        {
            OrderNo = input.OrderNo,
            CustomerName = input.CustomerName,
            Breadth = input.Breadth,
            LightSource = input.LightSource,
            Remark = input.Remark,
            Status = 0,
            Items = input.Items.Select(i => new OfferItemEntity
            {
                ColorName = i.ColorName,
                ColorSpec = i.ColorSpec,
                ColorQuantity = i.ColorQuantity,
                ColorExample = i.ColorExample
            }).ToList()
        };

        _offerRepository.Insert(offer);
        _dbContext.SaveChanges();
        return offer.Id;
    }

    public void LabPrice(OfferPriceInput input, long userId, string userName)
    {
        var offer = GetOfferOrThrow(input.OfferId);
        if (offer.Status != 0)
            throw Oops.Oh($"当前状态不允许化验室报价，期望状态：待化验室报价(0)，当前状态：{GetStatusText(offer.Status)}");

        offer.Status = 1;
        offer.LabPriceUserId = userId;
        offer.LabPriceUser = userName;
        offer.LabPriceTime = DateTimeOffset.Now;
        _offerRepository.Update(offer);

        UpdateItemPrices(input.Items, (e, p) => e.LabPrice = p);
    }

    public void SalerPrice(OfferPriceInput input, long userId, string userName)
    {
        var offer = GetOfferOrThrow(input.OfferId);
        if (offer.Status != 1)
            throw Oops.Oh($"当前状态不允许销售报价，期望状态：待销售报价(1)，当前状态：{GetStatusText(offer.Status)}");

        offer.Status = 2;
        offer.SalerPriceUserId = userId;
        offer.SalerPriceUser = userName;
        offer.SalerPriceTime = DateTimeOffset.Now;
        _offerRepository.Update(offer);

        UpdateItemPrices(input.Items, (e, p) => e.SalerPrice = p);
    }

    public void TechReview(OfferReviewInput input, long userId, string userName)
    {
        var offer = GetOfferOrThrow(input.OfferId);
        if (offer.Status != 2)
            throw Oops.Oh($"当前状态不允许技术审核，期望状态：待技术审核(2)，当前状态：{GetStatusText(offer.Status)}");

        if (input.Approved)
        {
            offer.Status = 3;
        }
        else
        {
            offer.Status = 0;
            AddComment(offer.Id, 0, input.Comment, userId, userName);
        }

        offer.TechReviewUserId = userId;
        offer.TechReviewUser = userName;
        offer.TechReviewTime = DateTimeOffset.Now;
        _offerRepository.Update(offer);
    }

    public void SalerReview(OfferReviewInput input, long userId, string userName)
    {
        var offer = GetOfferOrThrow(input.OfferId);
        if (offer.Status != 3)
            throw Oops.Oh($"当前状态不允许销售审核，期望状态：待销售审核(3)，当前状态：{GetStatusText(offer.Status)}");

        if (input.Approved)
        {
            offer.Status = 4;
        }
        else
        {
            offer.Status = 1;
            AddComment(offer.Id, 1, input.Comment, userId, userName);
        }

        offer.SalerReviewUserId = userId;
        offer.SalerReviewUser = userName;
        offer.SalerReviewTime = DateTimeOffset.Now;
        _offerRepository.Update(offer);
    }

    public void BossReview(OfferReviewInput input, long userId, string userName)
    {
        var offer = GetOfferOrThrow(input.OfferId);
        if (offer.Status != 4)
            throw Oops.Oh($"当前状态不允许总经理审核，期望状态：待总经理审核(4)，当前状态：{GetStatusText(offer.Status)}");

        if (input.Approved)
        {
            offer.Status = 5;
        }
        else
        {
            offer.Status = 3;
            AddComment(offer.Id, 2, input.Comment, userId, userName);
        }

        offer.BossReviewUserId = userId;
        offer.BossReviewUser = userName;
        offer.BossReviewTime = DateTimeOffset.Now;
        _offerRepository.Update(offer);
    }

    public PageOutput<OfferOutput> GetList(OfferQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);

        var query = _offerRepository.AsQueryable(false);

        if (input.Status.HasValue)
            query = query.Where(o => o.Status == input.Status.Value);

        if (!string.IsNullOrWhiteSpace(input.Keyword))
            query = query.Where(o => o.OrderNo.Contains(input.Keyword) || o.CustomerName.Contains(input.Keyword));

        var total = query.Count();
        var offers = query
            .OrderByDescending(o => o.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        var items = offers.Select(MapToListOutput).ToList();

        return PageOutput<OfferOutput>.Create(pageNumber, pageSize, total, items);
    }

    public OfferOutput GetById(long id)
    {
        var offer = _offerRepository
            .AsQueryable(false)
            .Include(o => o.Items)
            .Include(o => o.Comments)
            .FirstOrDefault(o => o.Id == id);

        if (offer == null)
            throw Oops.Oh("报价单不存在");

        return MapToOfferOutputWithDetails(offer);
    }

    private OfferEntity GetOfferOrThrow(long id)
    {
        var offer = _offerRepository.AsQueryable(false)
            .Include(o => o.Items)
            .FirstOrDefault(o => o.Id == id);

        if (offer == null)
            throw Oops.Oh("报价单不存在");

        return offer;
    }

    private void UpdateItemPrices(List<OfferItemPriceInput> items, Action<OfferItemEntity, decimal> setPrice)
    {
        foreach (var item in items)
        {
            var entity = _itemRepository.Find(item.ItemId);
            if (entity != null)
            {
                setPrice(entity, item.Price);
                _itemRepository.Update(entity);
            }
        }
    }

    private void AddComment(long offerId, int type, string content, long userId, string userName)
    {
        var comment = new OfferCommentEntity
        {
            OfferId = offerId,
            Type = type,
            Content = content,
            UserId = userId,
            UserName = userName
        };
        _commentRepository.Insert(comment);
    }

    private static string GetStatusText(int status) => status switch
    {
        0 => "待化验室报价",
        1 => "待销售报价",
        2 => "待技术审核",
        3 => "待销售审核",
        4 => "待总经理审核",
        5 => "已完成",
        _ => "未知"
    };

    private static string GetCommentTypeText(int type) => type switch
    {
        0 => "技术退审",
        1 => "销售退审",
        2 => "总经理退审",
        _ => "未知"
    };

    private static OfferOutput MapToListOutput(OfferEntity o) => new()
    {
        Id = o.Id,
        OrderNo = o.OrderNo,
        CustomerName = o.CustomerName,
        Breadth = o.Breadth,
        LightSource = o.LightSource,
        Remark = o.Remark,
        Status = o.Status,
        StatusText = GetStatusText(o.Status),
        LabPriceUserId = o.LabPriceUserId,
        LabPriceUser = o.LabPriceUser,
        LabPriceTime = o.LabPriceTime?.DateTime,
        SalerPriceUserId = o.SalerPriceUserId,
        SalerPriceUser = o.SalerPriceUser,
        SalerPriceTime = o.SalerPriceTime?.DateTime,
        TechReviewUserId = o.TechReviewUserId,
        TechReviewUser = o.TechReviewUser,
        TechReviewTime = o.TechReviewTime?.DateTime,
        SalerReviewUserId = o.SalerReviewUserId,
        SalerReviewUser = o.SalerReviewUser,
        SalerReviewTime = o.SalerReviewTime?.DateTime,
        BossReviewUserId = o.BossReviewUserId,
        BossReviewUser = o.BossReviewUser,
        BossReviewTime = o.BossReviewTime?.DateTime,
        CreatedTime = o.CreatedTime.DateTime
    };

    private static OfferOutput MapToOfferOutputWithDetails(OfferEntity o) => new()
    {
        Id = o.Id,
        OrderNo = o.OrderNo,
        CustomerName = o.CustomerName,
        Breadth = o.Breadth,
        LightSource = o.LightSource,
        Remark = o.Remark,
        Status = o.Status,
        StatusText = GetStatusText(o.Status),
        LabPriceUserId = o.LabPriceUserId,
        LabPriceUser = o.LabPriceUser,
        LabPriceTime = o.LabPriceTime?.DateTime,
        SalerPriceUserId = o.SalerPriceUserId,
        SalerPriceUser = o.SalerPriceUser,
        SalerPriceTime = o.SalerPriceTime?.DateTime,
        TechReviewUserId = o.TechReviewUserId,
        TechReviewUser = o.TechReviewUser,
        TechReviewTime = o.TechReviewTime?.DateTime,
        SalerReviewUserId = o.SalerReviewUserId,
        SalerReviewUser = o.SalerReviewUser,
        SalerReviewTime = o.SalerReviewTime?.DateTime,
        BossReviewUserId = o.BossReviewUserId,
        BossReviewUser = o.BossReviewUser,
        BossReviewTime = o.BossReviewTime?.DateTime,
        CreatedTime = o.CreatedTime.DateTime,
        Items = o.Items?.Select(i => new OfferItemOutput
        {
            Id = i.Id,
            OfferId = i.OfferId,
            ColorName = i.ColorName,
            ColorSpec = i.ColorSpec,
            ColorQuantity = i.ColorQuantity,
            ColorExample = i.ColorExample,
            LabPrice = i.LabPrice,
            SalerPrice = i.SalerPrice
        }).ToList() ?? [],
        Comments = o.Comments?.Select(c => new OfferCommentOutput
        {
            Id = c.Id,
            Type = c.Type,
            TypeText = GetCommentTypeText(c.Type),
            Content = c.Content,
            UserId = c.UserId,
            UserName = c.UserName,
            CreatedTime = c.CreatedTime.DateTime
        }).OrderByDescending(c => c.CreatedTime).ToList() ?? []
    };
}
