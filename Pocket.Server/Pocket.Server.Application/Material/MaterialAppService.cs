using Pocket.Server.Application.Material.Dtos;
using Pocket.Server.Application.Material.Services;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Material;

/// <summary>
/// 物料管理 API 服务
/// </summary>
public class MaterialAppService : IDynamicApiController
{
    private readonly IMaterialService _materialService;

    public MaterialAppService(IMaterialService materialService)
    {
        _materialService = materialService;
    }

    /// <summary>
    /// 分页查询物料列表
    /// </summary>
    [Authorize]
    public PageOutput<MaterialOutput> GetList([FromQuery] MaterialQueryInput input)
    {
        return _materialService.GetList(input);
    }

    /// <summary>
    /// 根据 ID 获取物料
    /// </summary>
    [Authorize]
    public MaterialOutput GetById([FromQuery] long id)
    {
        return _materialService.GetById(id);
    }

    /// <summary>
    /// 获取全部物料（不分页）
    /// </summary>
    [Authorize]
    public List<MaterialOutput> GetAll()
    {
        return _materialService.GetAll();
    }

    /// <summary>
    /// 新增物料
    /// </summary>
    [Authorize]
    [HttpPost("post")]
    public void Post(MaterialInput input)
    {
        _materialService.Create(input);
    }

    /// <summary>
    /// 编辑物料
    /// </summary>
    [Authorize]
    [HttpPut("put")]
    public void Put(MaterialInput input)
    {
        _materialService.Update(input);
    }

    /// <summary>
    /// 删除物料
    /// </summary>
    [Authorize]
    [HttpDelete("delete")]
    public void Delete([FromQuery] long id)
    {
        _materialService.Delete(id);
    }
}
