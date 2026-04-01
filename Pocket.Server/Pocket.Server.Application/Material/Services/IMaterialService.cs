using Pocket.Server.Application.Material.Dtos;
using Pocket.Server.Core.Models;

namespace Pocket.Server.Application.Material.Services;

/// <summary>
/// 物料服务接口
/// </summary>
public interface IMaterialService
{
    /// <summary>
    /// 分页查询物料列表
    /// </summary>
    PageOutput<MaterialOutput> GetList(MaterialQueryInput input);

    /// <summary>
    /// 根据 ID 获取物料
    /// </summary>
    MaterialOutput GetById(long id);

    /// <summary>
    /// 获取全部物料（不分页）
    /// </summary>
    List<MaterialOutput> GetAll();

    /// <summary>
    /// 创建物料
    /// </summary>
    void Create(MaterialInput input);

    /// <summary>
    /// 更新物料
    /// </summary>
    void Update(MaterialInput input);

    /// <summary>
    /// 删除物料（软删除）
    /// </summary>
    void Delete(long id);
}
