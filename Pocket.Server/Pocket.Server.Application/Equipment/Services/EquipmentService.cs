using Pocket.Server.Application.Equipment.Dtos;
using Pocket.Server.Core.Models;
using EquipmentEntity = Pocket.Server.EntityFramework.Core.Entities.Equipment;

namespace Pocket.Server.Application.Equipment.Services;

/// <summary>
/// 设备服务实现
/// </summary>
public class EquipmentService : IEquipmentService, IScoped
{
    private readonly IRepository<EquipmentEntity> _equipmentRepository;

    public EquipmentService(IRepository<EquipmentEntity> equipmentRepository)
    {
        _equipmentRepository = equipmentRepository;
    }

    /// <summary>
    /// 分页查询设备列表
    /// </summary>
    public PageOutput<EquipmentOutput> GetList(EquipmentQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);
        var query = _equipmentRepository.AsQueryable(false);

        if (!string.IsNullOrWhiteSpace(input.Keyword))
            query = query.Where(e => e.Code.Contains(input.Keyword) || e.Name.Contains(input.Keyword));

        var total = query.Count();
        var items = query
            .OrderByDescending(e => e.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(e => new EquipmentOutput
            {
                Id = e.Id,
                Code = e.Code,
                Name = e.Name,
                Remark = e.Remark,
                CreatedTime = e.CreatedTime.DateTime
            })
            .ToList();

        return PageOutput<EquipmentOutput>.Create(pageNumber, pageSize, total, items);
    }

    /// <summary>
    /// 根据 ID 获取设备
    /// </summary>
    public EquipmentOutput GetById(long id)
    {
        var equipment = _equipmentRepository.AsQueryable(false).FirstOrDefault(e => e.Id == id);
        if (equipment == null)
            throw Oops.Oh("设备不存在");

        return new EquipmentOutput
        {
            Id = equipment.Id,
            Code = equipment.Code,
            Name = equipment.Name,
            Remark = equipment.Remark,
            CreatedTime = equipment.CreatedTime.DateTime
        };
    }

    /// <summary>
    /// 获取全部设备（不分页）
    /// </summary>
    public List<EquipmentOutput> GetAll()
    {
        return _equipmentRepository.AsQueryable(false)
            .OrderBy(e => e.Code)
            .Select(e => new EquipmentOutput
            {
                Id = e.Id,
                Code = e.Code,
                Name = e.Name,
                Remark = e.Remark,
                CreatedTime = e.CreatedTime.DateTime
            })
            .ToList();
    }

    /// <summary>
    /// 创建设备
    /// </summary>
    public void Create(EquipmentInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Code))
            throw Oops.Oh("设备编码不能为空");
        if (string.IsNullOrWhiteSpace(input.Name))
            throw Oops.Oh("设备名称不能为空");
        if (input.Code.Length > 50)
            throw Oops.Oh("设备编码长度不能超过50个字符");
        if (input.Name.Length > 100)
            throw Oops.Oh("设备名称长度不能超过100个字符");

        if (_equipmentRepository.AsQueryable().Any(e => e.Code == input.Code))
            throw Oops.Oh("设备编码已存在");
        if (_equipmentRepository.AsQueryable().Any(e => e.Name == input.Name))
            throw Oops.Oh("设备名称已存在");

        var equipment = new EquipmentEntity
        {
            Code = input.Code,
            Name = input.Name,
            Remark = input.Remark
        };

        _equipmentRepository.Insert(equipment);
    }

    /// <summary>
    /// 更新设备
    /// </summary>
    public void Update(EquipmentInput input)
    {
        if (input.Id == null)
            throw Oops.Oh("设备 ID 不能为空");

        var equipment = _equipmentRepository.AsQueryable(false).FirstOrDefault(e => e.Id == input.Id.Value);
        if (equipment == null)
            throw Oops.Oh("设备不存在");

        // 检查编码唯一性（排除自身）
        if (_equipmentRepository.AsQueryable().Any(e => e.Code == input.Code && e.Id != input.Id.Value))
            throw Oops.Oh("设备编码已存在");
        // 检查名称唯一性（排除自身）
        if (_equipmentRepository.AsQueryable().Any(e => e.Name == input.Name && e.Id != input.Id.Value))
            throw Oops.Oh("设备名称已存在");

        equipment.Code = input.Code;
        equipment.Name = input.Name;
        equipment.Remark = input.Remark;

        _equipmentRepository.Update(equipment);
    }

    /// <summary>
    /// 删除设备（硬删除 — Equipment 实体无软删除需求，设备变动频率低且有审计日志保障）
    /// </summary>
    public void Delete(long id)
    {
        var equipment = _equipmentRepository.AsQueryable(false).FirstOrDefault(e => e.Id == id);
        if (equipment == null)
            throw Oops.Oh("设备不存在");

        _equipmentRepository.Delete(equipment);
    }
}
