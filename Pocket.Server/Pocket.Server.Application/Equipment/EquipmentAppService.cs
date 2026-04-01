using Pocket.Server.Application.Equipment.Dtos;
using Pocket.Server.Application.Equipment.Services;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Equipment;

/// <summary>
/// 设备管理 API 服务
/// </summary>
public class EquipmentAppService : IDynamicApiController
{
    private readonly IEquipmentService _equipmentService;

    public EquipmentAppService(IEquipmentService equipmentService)
    {
        _equipmentService = equipmentService;
    }

    /// <summary>
    /// 分页查询设备列表
    /// </summary>
    [Authorize]
    public PageOutput<EquipmentOutput> GetList([FromQuery] EquipmentQueryInput input)
    {
        return _equipmentService.GetList(input);
    }

    /// <summary>
    /// 根据 ID 获取设备
    /// </summary>
    [Authorize]
    public EquipmentOutput GetById([FromQuery] long id)
    {
        return _equipmentService.GetById(id);
    }

    /// <summary>
    /// 获取全部设备（不分页）
    /// </summary>
    [Authorize]
    public List<EquipmentOutput> GetAll()
    {
        return _equipmentService.GetAll();
    }

    /// <summary>
    /// 新增设备
    /// </summary>
    [Authorize]
    [HttpPost("post")]
    public void Post(EquipmentInput input)
    {
        _equipmentService.Create(input);
    }

    /// <summary>
    /// 编辑设备
    /// </summary>
    [Authorize]
    [HttpPut("put")]
    public void Put(EquipmentInput input)
    {
        _equipmentService.Update(input);
    }

    /// <summary>
    /// 删除设备
    /// </summary>
    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _equipmentService.Delete(id);
    }
}
