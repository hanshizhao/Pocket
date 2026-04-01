using Pocket.Server.Application.Material.Dtos;
using Pocket.Server.Core.Models;
using MaterialEntity = Pocket.Server.EntityFramework.Core.Entities.Material;

namespace Pocket.Server.Application.Material.Services;

/// <summary>
/// 物料服务实现
/// </summary>
public class MaterialService : IMaterialService, IScoped
{
    private readonly IRepository<MaterialEntity> _materialRepository;

    public MaterialService(IRepository<MaterialEntity> materialRepository)
    {
        _materialRepository = materialRepository;
    }

    /// <summary>
    /// 分页查询物料列表
    /// </summary>
    public PageOutput<MaterialOutput> GetList(MaterialQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);
        var query = _materialRepository.AsQueryable(false);

        if (!string.IsNullOrWhiteSpace(input.Keyword))
            query = query.Where(m => m.Code.Contains(input.Keyword) || m.Name.Contains(input.Keyword));

        if (input.Type.HasValue)
            query = query.Where(m => m.Type == input.Type.Value);

        var total = query.Count();
        var items = query
            .OrderByDescending(m => m.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(m => new MaterialOutput
            {
                Id = m.Id,
                Type = m.Type,
                Code = m.Code,
                Name = m.Name,
                Origin = m.Origin,
                Brand = m.Brand,
                Unit = m.Unit,
                UnitPrice = m.UnitPrice,
                Remark = m.Remark,
                CreatedTime = m.CreatedTime.DateTime
            })
            .ToList();

        return PageOutput<MaterialOutput>.Create(pageNumber, pageSize, total, items);
    }

    /// <summary>
    /// 根据 ID 获取物料
    /// </summary>
    public MaterialOutput GetById(long id)
    {
        var material = _materialRepository.AsQueryable(false).FirstOrDefault(m => m.Id == id);
        if (material == null)
            throw Oops.Oh("物料不存在");

        return new MaterialOutput
        {
            Id = material.Id,
            Type = material.Type,
            Code = material.Code,
            Name = material.Name,
            Origin = material.Origin,
            Brand = material.Brand,
            Unit = material.Unit,
            UnitPrice = material.UnitPrice,
            Remark = material.Remark,
            CreatedTime = material.CreatedTime.DateTime
        };
    }

    /// <summary>
    /// 获取全部物料（不分页）
    /// </summary>
    public List<MaterialOutput> GetAll()
    {
        return _materialRepository.AsQueryable(false)
            .OrderBy(m => m.Code)
            .Select(m => new MaterialOutput
            {
                Id = m.Id,
                Type = m.Type,
                Code = m.Code,
                Name = m.Name,
                Origin = m.Origin,
                Brand = m.Brand,
                Unit = m.Unit,
                UnitPrice = m.UnitPrice,
                Remark = m.Remark,
                CreatedTime = m.CreatedTime.DateTime
            })
            .ToList();
    }

    /// <summary>
    /// 创建物料
    /// </summary>
    public void Create(MaterialInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Code))
            throw Oops.Oh("物料编码不能为空");
        if (string.IsNullOrWhiteSpace(input.Name))
            throw Oops.Oh("物料名称不能为空");
        if (input.Code.Length > 50)
            throw Oops.Oh("物料编码长度不能超过50个字符");
        if (input.Name.Length > 100)
            throw Oops.Oh("物料名称长度不能超过100个字符");
        if (input.Type < 1 || input.Type > 3)
            throw Oops.Oh("物料类型无效，有效值：1=染料, 2=助剂, 3=化学品");

        if (_materialRepository.AsQueryable(false).Any(m => m.Code == input.Code && !m.IsDeleted))
            throw Oops.Oh("物料编码已存在");

        var material = new MaterialEntity
        {
            Type = input.Type,
            Code = input.Code,
            Name = input.Name,
            Origin = input.Origin,
            Brand = input.Brand,
            Unit = input.Unit,
            UnitPrice = input.UnitPrice,
            Remark = input.Remark
        };

        _materialRepository.Insert(material);
    }

    /// <summary>
    /// 更新物料
    /// </summary>
    public void Update(MaterialInput input)
    {
        if (input.Id == null)
            throw Oops.Oh("物料 ID 不能为空");

        var material = _materialRepository.AsQueryable(false).FirstOrDefault(m => m.Id == input.Id.Value && !m.IsDeleted);
        if (material == null)
            throw Oops.Oh("物料不存在");

        // 检查编码唯一性（排除自身，忽略已软删除记录）
        if (_materialRepository.AsQueryable(false).Any(m => m.Code == input.Code && !m.IsDeleted && m.Id != input.Id.Value))
            throw Oops.Oh("物料编码已存在");

        material.Type = input.Type;
        material.Code = input.Code;
        material.Name = input.Name;
        material.Origin = input.Origin;
        material.Brand = input.Brand;
        material.Unit = input.Unit;
        material.UnitPrice = input.UnitPrice;
        material.Remark = input.Remark;

        _materialRepository.Update(material);
    }

    /// <summary>
    /// 删除物料（软删除）
    /// </summary>
    public void Delete(long id)
    {
        var material = _materialRepository.AsQueryable(false).FirstOrDefault(m => m.Id == id && !m.IsDeleted);
        if (material == null)
            throw Oops.Oh("物料不存在");

        material.IsDeleted = true;
        // 追加删除后缀释放唯一索引，允许新建同编码物料
        material.Code = $"{material.Code}__del_{material.Id}";
        _materialRepository.Update(material);
    }
}
