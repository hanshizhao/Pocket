using Pocket.Server.Application.Equipment.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Equipment.Services;

/// <summary>
/// 设备服务接口
/// </summary>
public interface IEquipmentService
{
    /// <summary>
    /// 分页查询设备列表
    /// </summary>
    PageOutput<EquipmentOutput> GetList(EquipmentQueryInput input);

    /// <summary>
    /// 根据 ID 获取设备
    /// </summary>
    EquipmentOutput GetById(long id);

    /// <summary>
    /// 获取全部设备（不分页）
    /// </summary>
    List<EquipmentOutput> GetAll();

    /// <summary>
    /// 创建设备
    /// </summary>
    void Create(EquipmentInput input);

    /// <summary>
    /// 更新设备
    /// </summary>
    void Update(EquipmentInput input);

    /// <summary>
    /// 删除设备
    /// </summary>
    void Delete(long id);
}
