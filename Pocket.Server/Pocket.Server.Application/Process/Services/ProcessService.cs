using Pocket.Server.Application.Process.Dtos;
using Pocket.Server.Core.Models;
using Pocket.Server.EntityFramework.Core;
using EquipmentEntity = Pocket.Server.EntityFramework.Core.Entities.Equipment;
using ProcessNodeEntity = Pocket.Server.EntityFramework.Core.Entities.ProcessNode;
using ProcessGroupEntity = Pocket.Server.EntityFramework.Core.Entities.ProcessGroup;
using ProcessMappingEntity = Pocket.Server.EntityFramework.Core.Entities.ProcessMapping;
using ProcessNodeEquipmentEntity = Pocket.Server.EntityFramework.Core.Entities.ProcessNodeEquipment;

namespace Pocket.Server.Application.Process.Services;

/// <summary>
/// 工艺管理服务实现
/// </summary>
public class ProcessService : IProcessService, IScoped
{
    private readonly IRepository<ProcessNodeEntity> _nodeRepository;
    private readonly IRepository<ProcessGroupEntity> _groupRepository;
    private readonly IRepository<EquipmentEntity> _equipmentRepository;
    private readonly DefaultDbContext _dbContext;

    public ProcessService(
        IRepository<ProcessNodeEntity> nodeRepository,
        IRepository<ProcessGroupEntity> groupRepository,
        IRepository<EquipmentEntity> equipmentRepository,
        DefaultDbContext dbContext)
    {
        _nodeRepository = nodeRepository;
        _groupRepository = groupRepository;
        _equipmentRepository = equipmentRepository;
        _dbContext = dbContext;
    }

    // ===== 工艺节点 =====

    /// <summary>
    /// 分页查询工艺节点列表
    /// </summary>
    public PageOutput<ProcessNodeOutput> GetNodeList(ProcessNodeQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);
        var query = _nodeRepository.AsQueryable(false);

        if (!string.IsNullOrWhiteSpace(input.Keyword))
            query = query.Where(n => n.Code.Contains(input.Keyword) || n.Name.Contains(input.Keyword));

        var total = query.Count();
        var items = query
            .OrderByDescending(n => n.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(n => new ProcessNodeOutput
            {
                Id = n.Id,
                Sequence = n.Sequence,
                Code = n.Code,
                Name = n.Name,
                Remark = n.Remark,
                EquipmentIds = n.NodeEquipments.Select(ne => ne.EquipmentId).ToList(),
                CreatedTime = n.CreatedTime.DateTime
            })
            .ToList();

        return PageOutput<ProcessNodeOutput>.Create(pageNumber, pageSize, total, items);
    }

    /// <summary>
    /// 根据 ID 获取工艺节点
    /// </summary>
    public ProcessNodeOutput GetNodeById(long id)
    {
        var node = _nodeRepository.AsQueryable(false)
            .FirstOrDefault(n => n.Id == id);
        if (node == null)
            throw Oops.Oh("节点不存在");

        return new ProcessNodeOutput
        {
            Id = node.Id,
            Sequence = node.Sequence,
            Code = node.Code,
            Name = node.Name,
            Remark = node.Remark,
            EquipmentIds = _dbContext.ProcessNodeEquipments
                .Where(ne => ne.ProcessNodeId == id)
                .Select(ne => ne.EquipmentId)
                .ToList(),
            CreatedTime = node.CreatedTime.DateTime
        };
    }

    /// <summary>
    /// 获取全部工艺节点（不分页）
    /// </summary>
    public List<ProcessNodeOutput> GetNodeAll()
    {
        return _nodeRepository.AsQueryable(false)
            .OrderBy(n => n.Sequence)
            .Select(n => new ProcessNodeOutput
            {
                Id = n.Id,
                Sequence = n.Sequence,
                Code = n.Code,
                Name = n.Name,
                Remark = n.Remark,
                EquipmentIds = n.NodeEquipments.Select(ne => ne.EquipmentId).ToList(),
                CreatedTime = n.CreatedTime.DateTime
            })
            .ToList();
    }

    /// <summary>
    /// 创建工艺节点
    /// </summary>
    public void CreateNode(ProcessNodeInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Code))
            throw Oops.Oh("节点编码不能为空");
        if (string.IsNullOrWhiteSpace(input.Name))
            throw Oops.Oh("节点名称不能为空");
        if (input.Code.Length > 50)
            throw Oops.Oh("节点编码长度不能超过50个字符");
        if (input.Name.Length > 100)
            throw Oops.Oh("节点名称长度不能超过100个字符");

        if (_nodeRepository.AsQueryable().Any(n => n.Code == input.Code))
            throw Oops.Oh("节点编码已存在");

        // 校验设备 ID 是否存在
        var equipmentIds = (input.EquipmentIds ?? []).Distinct().ToList();
        if (equipmentIds.Count > 0)
        {
            var existingCount = _equipmentRepository.AsQueryable(false)
                .Count(e => equipmentIds.Contains(e.Id));
            if (existingCount != equipmentIds.Count)
                throw Oops.Oh("关联的设备不存在");
        }

        var node = new ProcessNodeEntity
        {
            Sequence = input.Sequence,
            Code = input.Code,
            Name = input.Name,
            Remark = input.Remark,
            NodeEquipments = (input.EquipmentIds ?? [])
                .Select(eid => new ProcessNodeEquipmentEntity { EquipmentId = eid })
                .ToList()
        };

        _nodeRepository.Insert(node);
    }

    /// <summary>
    /// 更新工艺节点
    /// </summary>
    public void UpdateNode(ProcessNodeInput input)
    {
        if (input.Id == null)
            throw Oops.Oh("节点 ID 不能为空");

        var node = _nodeRepository.AsQueryable()
            .FirstOrDefault(n => n.Id == input.Id.Value);
        if (node == null)
            throw Oops.Oh("节点不存在");

        // 检查编码唯一性（排除自身）
        if (_nodeRepository.AsQueryable().Any(n => n.Code == input.Code && n.Id != input.Id.Value))
            throw Oops.Oh("节点编码已存在");

        // 校验设备 ID 是否存在
        var updEquipmentIds = (input.EquipmentIds ?? []).Distinct().ToList();
        if (updEquipmentIds.Count > 0)
        {
            var existingCount = _equipmentRepository.AsQueryable(false)
                .Count(e => updEquipmentIds.Contains(e.Id));
            if (existingCount != updEquipmentIds.Count)
                throw Oops.Oh("关联的设备不存在");
        }

        node.Sequence = input.Sequence;
        node.Code = input.Code;
        node.Name = input.Name;
        node.Remark = input.Remark;

        // 同步维护设备关联：先删除旧的，再添加新的
        var existingNodeEquipments = _dbContext.ProcessNodeEquipments
            .Where(ne => ne.ProcessNodeId == node.Id)
            .ToList();
        _dbContext.ProcessNodeEquipments.RemoveRange(existingNodeEquipments);

        foreach (var eid in input.EquipmentIds ?? [])
        {
            _dbContext.ProcessNodeEquipments.Add(new ProcessNodeEquipmentEntity
            {
                ProcessNodeId = node.Id,
                EquipmentId = eid
            });
        }

        _nodeRepository.Update(node);
    }

    /// <summary>
    /// 删除工艺节点（硬删除 — 同时清理关联映射和设备关联）
    /// </summary>
    public void DeleteNode(long id)
    {
        var node = _nodeRepository.AsQueryable().FirstOrDefault(n => n.Id == id);
        if (node == null)
            throw Oops.Oh("节点不存在");

        // 删除节点-设备关联
        var nodeEquipments = _dbContext.ProcessNodeEquipments
            .Where(ne => ne.ProcessNodeId == id)
            .ToList();
        _dbContext.ProcessNodeEquipments.RemoveRange(nodeEquipments);

        // 删除包含此节点的路线映射
        var mappings = _dbContext.ProcessMappings
            .Where(m => m.ProcessNodeId == id)
            .ToList();
        _dbContext.ProcessMappings.RemoveRange(mappings);

        _nodeRepository.Delete(node);
    }

    // ===== 工艺路线 =====

    /// <summary>
    /// 分页查询工艺路线列表
    /// </summary>
    public PageOutput<ProcessGroupOutput> GetGroupList(ProcessGroupQueryInput input)
    {
        var pageNumber = Math.Max(1, input.PageNumber);
        var pageSize = Math.Clamp(input.PageSize, 1, 100);
        var query = _groupRepository.AsQueryable(false);

        if (!string.IsNullOrWhiteSpace(input.Keyword))
            query = query.Where(g => g.Code.Contains(input.Keyword) || g.Name.Contains(input.Keyword));

        var total = query.Count();
        var items = query
            .OrderByDescending(g => g.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(g => new ProcessGroupOutput
            {
                Id = g.Id,
                Code = g.Code,
                Name = g.Name,
                Remark = g.Remark,
                Nodes = g.ProcessMappings
                    .OrderBy(m => m.SortOrder)
                    .Select(m => new ProcessNodeInGroup
                    {
                        NodeId = m.ProcessNodeId,
                        NodeName = m.ProcessNode.Name,
                        SortOrder = m.SortOrder
                    })
                    .ToList(),
                CreatedTime = g.CreatedTime.DateTime
            })
            .ToList();

        return PageOutput<ProcessGroupOutput>.Create(pageNumber, pageSize, total, items);
    }

    /// <summary>
    /// 根据 ID 获取工艺路线（含节点详情）
    /// </summary>
    public ProcessGroupOutput GetGroupById(long id)
    {
        var group = _groupRepository.AsQueryable(false)
            .FirstOrDefault(g => g.Id == id);
        if (group == null)
            throw Oops.Oh("工艺路线不存在");

        var mappings = _dbContext.ProcessMappings
            .Where(m => m.ProcessGroupId == id)
            .OrderBy(m => m.SortOrder)
            .Select(m => new ProcessNodeInGroup
            {
                NodeId = m.ProcessNodeId,
                NodeName = m.ProcessNode.Name,
                SortOrder = m.SortOrder
            })
            .ToList();

        return new ProcessGroupOutput
        {
            Id = group.Id,
            Code = group.Code,
            Name = group.Name,
            Remark = group.Remark,
            Nodes = mappings,
            CreatedTime = group.CreatedTime.DateTime
        };
    }

    /// <summary>
    /// 创建工艺路线
    /// </summary>
    public void CreateGroup(ProcessGroupInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Code))
            throw Oops.Oh("路线编码不能为空");
        if (string.IsNullOrWhiteSpace(input.Name))
            throw Oops.Oh("路线名称不能为空");
        if (input.Code.Length > 50)
            throw Oops.Oh("路线编码长度不能超过50个字符");
        if (input.Name.Length > 100)
            throw Oops.Oh("路线名称长度不能超过100个字符");

        if (_groupRepository.AsQueryable().Any(g => g.Code == input.Code))
            throw Oops.Oh("路线编码已存在");

        // 校验节点 ID 是否存在
        var nodeIds = (input.NodeMappings ?? []).Select(m => m.NodeId).Distinct().ToList();
        if (nodeIds.Count > 0)
        {
            var existingCount = _nodeRepository.AsQueryable(false)
                .Count(n => nodeIds.Contains(n.Id));
            if (existingCount != nodeIds.Count)
                throw Oops.Oh("关联的工艺节点不存在");
        }

        var group = new ProcessGroupEntity
        {
            Code = input.Code,
            Name = input.Name,
            Remark = input.Remark,
            ProcessMappings = (input.NodeMappings ?? [])
                .Select((m, idx) => new ProcessMappingEntity
                {
                    ProcessNodeId = m.NodeId,
                    SortOrder = m.SortOrder > 0 ? m.SortOrder : idx + 1
                })
                .ToList()
        };

        _groupRepository.Insert(group);
    }

    /// <summary>
    /// 更新工艺路线
    /// </summary>
    public void UpdateGroup(ProcessGroupInput input)
    {
        if (input.Id == null)
            throw Oops.Oh("路线 ID 不能为空");

        var group = _groupRepository.AsQueryable()
            .FirstOrDefault(g => g.Id == input.Id.Value);
        if (group == null)
            throw Oops.Oh("工艺路线不存在");

        // 检查编码唯一性（排除自身）
        if (_groupRepository.AsQueryable().Any(g => g.Code == input.Code && g.Id != input.Id.Value))
            throw Oops.Oh("路线编码已存在");

        // 校验节点 ID 是否存在
        var updNodeIds = (input.NodeMappings ?? []).Select(m => m.NodeId).Distinct().ToList();
        if (updNodeIds.Count > 0)
        {
            var existingCount = _nodeRepository.AsQueryable(false)
                .Count(n => updNodeIds.Contains(n.Id));
            if (existingCount != updNodeIds.Count)
                throw Oops.Oh("关联的工艺节点不存在");
        }

        group.Code = input.Code;
        group.Name = input.Name;
        group.Remark = input.Remark;

        // 同步维护节点映射：先删除旧的，再添加新的
        var existingMappings = _dbContext.ProcessMappings
            .Where(m => m.ProcessGroupId == group.Id)
            .ToList();
        _dbContext.ProcessMappings.RemoveRange(existingMappings);

        foreach (var (mapping, idx) in (input.NodeMappings ?? []).Select((m, i) => (m, i)))
        {
            _dbContext.ProcessMappings.Add(new ProcessMappingEntity
            {
                ProcessGroupId = group.Id,
                ProcessNodeId = mapping.NodeId,
                SortOrder = mapping.SortOrder > 0 ? mapping.SortOrder : idx + 1
            });
        }

        _groupRepository.Update(group);
    }

    /// <summary>
    /// 删除工艺路线（硬删除 — 同时清理关联映射）
    /// </summary>
    public void DeleteGroup(long id)
    {
        var group = _groupRepository.AsQueryable().FirstOrDefault(g => g.Id == id);
        if (group == null)
            throw Oops.Oh("工艺路线不存在");

        // 删除路线-节点映射
        var mappings = _dbContext.ProcessMappings
            .Where(m => m.ProcessGroupId == id)
            .ToList();
        _dbContext.ProcessMappings.RemoveRange(mappings);

        _groupRepository.Delete(group);
    }
}
