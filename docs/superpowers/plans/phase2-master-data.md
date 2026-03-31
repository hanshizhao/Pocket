# P2 主数据 — 物料 + 机台 + 工艺管理 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现三个独立 CRUD 模块（物料、机台、工艺）+ 系统参数配置，为后续业务提供主数据基础。

**Architecture:** 沿用 P1 建立的后端（Entity + Config + Service + AppService）和前端（API + Page + Router）模式。每个模块遵循相同的四层结构。

**Tech Stack:** 同 P1

---

## File Structure

### Backend

```
Pocket.Server.EntityFramework.Core/
  Entities/
    Material.cs
    Equipment.cs
    ProcessNode.cs
    ProcessGroup.cs
    ProcessMapping.cs
    ProcessNodeEquipment.cs
    SystemParameter.cs
    WeighingBinConfig.cs
  Configs/
    MaterialConfig.cs
    EquipmentConfig.cs
    ProcessNodeConfig.cs
    ProcessGroupConfig.cs
    ProcessMappingConfig.cs
    ProcessNodeEquipmentConfig.cs
    SystemParameterConfig.cs
    WeighingBinConfig.cs

Pocket.Server.Application/
  Material/
    Dtos/MaterialInput.cs, MaterialOutput.cs, MaterialQueryInput.cs
    Services/IMaterialService.cs, MaterialService.cs
    MaterialAppService.cs
  Equipment/
    Dtos/EquipmentInput.cs, EquipmentOutput.cs, EquipmentQueryInput.cs
    Services/IEquipmentService.cs, EquipmentService.cs
    EquipmentAppService.cs
  Process/
    Dtos/ProcessNodeInput.cs, ProcessNodeOutput.cs, ProcessGroupInput.cs, ProcessGroupOutput.cs
    Services/IProcessService.cs, ProcessService.cs
    ProcessAppService.cs
  SystemConfig/
    Dtos/SystemParameterOutput.cs, WeighingBinConfigInput.cs
    Services/ISystemConfigService.cs, SystemConfigService.cs
    SystemConfigAppService.cs
```

### Frontend

```
src/
  api/model/materialModel.ts, equipmentModel.ts, processModel.ts, systemConfigModel.ts
  api/material.ts, equipment.ts, process.ts, systemConfig.ts
  pages/master/material/index.vue + components/MaterialForm.vue
  pages/master/equipment/index.vue + components/EquipmentForm.vue
  pages/master/process/ProcessNodePage.vue + ProcessGroupPage.vue + components/...
  router/modules/master.ts
```

---

## Task 1: 后端实体 — Material / Equipment / Process / SystemParameter

**Files:**
- Create: 8 个实体文件 + 8 个配置文件
- Modify: `DefaultDbContext.cs` — 添加 DbSet

- [ ] **Step 1: 创建 Material 实体和配置**

`Entities/Material.cs`：
```csharp
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

public class Material : BaseEntity
{
    public string Type { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Origin { get; set; }
    public string? Brand { get; set; }
    public string? Unit { get; set; }
    public decimal UnitPrice { get; set; }
    public string? Remark { get; set; }
}
```

`Configs/MaterialConfig.cs`：
```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Pocket.Server.EntityFramework.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Configs;

public class MaterialConfig : IEntityTypeConfiguration<Material>
{
    public void Configure(EntityTypeBuilder<Material> builder)
    {
        builder.HasIndex(m => m.Code).IsUnique();
        builder.Property(m => m.Type).HasMaxLength(20).IsRequired();
        builder.Property(m => m.Code).HasMaxLength(50).IsRequired();
        builder.Property(m => m.Name).HasMaxLength(100).IsRequired();
        builder.HasQueryFilter(m => !m.IsDeleted);
    }
}
```

- [ ] **Step 2: 创建 Equipment 实体和配置**

`Entities/Equipment.cs`：
```csharp
using Pocket.Server.Core.Entities;

namespace Pocket.Server.EntityFramework.Core.Entities;

public class Equipment : BaseEntity
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Remark { get; set; }
}
```

`Configs/EquipmentConfig.cs`：唯一索引 Code 和 Name，全局查询过滤器 IsDeleted。

- [ ] **Step 3: 创建 ProcessNode / ProcessGroup / ProcessMapping / ProcessNodeEquipment 实体和配置**

```csharp
// ProcessNode.cs
public class ProcessNode : BaseEntity
{
    public int Sequence { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Remark { get; set; }
    public List<ProcessMapping> ProcessMappings { get; set; } = [];
    public List<ProcessNodeEquipment> NodeEquipments { get; set; } = [];
}

// ProcessGroup.cs
public class ProcessGroup : BaseEntity
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Remark { get; set; }
    public List<ProcessMapping> ProcessMappings { get; set; } = [];
}

// ProcessMapping.cs (多对多，含排序)
public class ProcessMapping
{
    public long ProcessGroupId { get; set; }
    public long ProcessNodeId { get; set; }
    public int SortOrder { get; set; }
    public ProcessGroup? ProcessGroup { get; set; }
    public ProcessNode? ProcessNode { get; set; }
}

// ProcessNodeEquipment.cs (多对多)
public class ProcessNodeEquipment
{
    public long ProcessNodeId { get; set; }
    public long EquipmentId { get; set; }
    public ProcessNode? ProcessNode { get; set; }
    public Equipment? Equipment { get; set; }
}
```

Fluent API 配置：
- `ProcessMapping`：复合主键 `(ProcessGroupId, ProcessNodeId)`，一对多导航
- `ProcessNodeEquipment`：复合主键 `(ProcessNodeId, EquipmentId)`
- ProcessNode/ProcessGroup：Code 和 Name 唯一索引

- [ ] **Step 4: 创建 SystemParameter / WeighingBinConfig 实体和配置**

```csharp
// SystemParameter.cs
public class SystemParameter
{
    public long Id { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string? Description { get; set; }
}

// WeighingBinConfig.cs
public class WeighingBinConfig
{
    public long Id { get; set; }
    public int BinNumber { get; set; }
    public string Name { get; set; } = string.Empty;
}
```

- [ ] **Step 5: 更新 DefaultDbContext 添加所有 DbSet**

在 `DefaultDbContext.cs` 中添加：
```csharp
public DbSet<Material> Materials { get; set; }
public DbSet<Equipment> Equipments { get; set; }
public DbSet<ProcessNode> ProcessNodes { get; set; }
public DbSet<ProcessGroup> ProcessGroups { get; set; }
public DbSet<ProcessMapping> ProcessMappings { get; set; }
public DbSet<ProcessNodeEquipment> ProcessNodeEquipments { get; set; }
public DbSet<SystemParameter> SystemParameters { get; set; }
public DbSet<WeighingBinConfig> WeighingBinConfigs { get; set; }
```

- [ ] **Step 6: 验证编译 + Commit**

```bash
cd Pocket.Server && dotnet build
git add -A && git commit -m "feat: add master data entities (material, equipment, process)"
```

---

## Task 2: 后端服务 — MaterialService / EquipmentService

**Files:**
- Create: 每个 DTO + Service 接口/实现 + AppService（共 12 个文件）

- [ ] **Step 1: 创建 Material DTOs**

```csharp
// MaterialInput.cs
public class MaterialInput
{
    public string Type { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Origin { get; set; }
    public string? Brand { get; set; }
    public string? Unit { get; set; }
    public decimal UnitPrice { get; set; }
    public string? Remark { get; set; }
}

// MaterialOutput.cs
public class MaterialOutput
{
    public long Id { get; set; }
    public string Type { get; set; }
    public string Code { get; set; }
    public string Name { get; set; }
    public string? Origin { get; set; }
    public string? Brand { get; set; }
    public string? Unit { get; set; }
    public decimal UnitPrice { get; set; }
    public string? Remark { get; set; }
    public DateTime CreatedTime { get; set; }
}

// MaterialQueryInput.cs
public class MaterialQueryInput
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public string? Keyword { get; set; }
    public string? Type { get; set; }
}
```

- [ ] **Step 2: 创建 MaterialService（标准 CRUD）**

接口定义标准 CRUD 方法：`GetList(query) → PageOutput`, `GetById(id)`, `GetAll()`, `Create(input)`, `Update(id, input)`, `Delete(id)`。

实现要点：
- 分页查询支持按类型筛选和关键词搜索（Code/Name 模糊匹配）
- `GetAll()` 返回全量数据供下拉选择使用（不分页）
- 新增/编辑时校验 Code 唯一
- 软删除

- [ ] **Step 3: 创建 MaterialAppService**

```csharp
public class MaterialAppService : IDynamicApiController
{
    // 标准 CRUD 端点
    // GetList, GetById, GetAll, Post, Put, Delete
}
```

- [ ] **Step 4: 创建 Equipment DTOs + Service + AppService（同 Material 模式）**

Equipment 结构更简单：Code、Name、Remark。遵循完全相同的 CRUD 模式。

- [ ] **Step 5: 验证编译 + Commit**

```bash
cd Pocket.Server && dotnet build
git add -A && git commit -m "feat: add material and equipment CRUD services"
```

---

## Task 3: 后端服务 — ProcessService + SystemConfigService

**Files:**
- Create: Process DTOs + Service + AppService
- Create: SystemConfig DTOs + Service + AppService

- [ ] **Step 1: 创建 Process DTOs**

```csharp
// ProcessNodeOutput.cs
public class ProcessNodeOutput
{
    public long Id { get; set; }
    public int Sequence { get; set; }
    public string Code { get; set; }
    public string Name { get; set; }
    public string? Remark { get; set; }
    public List<long> EquipmentIds { get; set; } = [];
}

// ProcessGroupOutput.cs
public class ProcessGroupOutput
{
    public long Id { get; set; }
    public string Code { get; set; }
    public string Name { get; set; }
    public string? Remark { get; set; }
    public List<ProcessNodeInGroup> Nodes { get; set; } = [];
}

// ProcessNodeInGroup.cs
public class ProcessNodeInGroup
{
    public long NodeId { get; set; }
    public string NodeName { get; set; }
    public int SortOrder { get; set; }
}

// ProcessGroupInput.cs
public class ProcessGroupInput
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Remark { get; set; }
    public List<ProcessNodeMappingInput> NodeMappings { get; set; } = [];
}

// ProcessNodeMappingInput.cs
public class ProcessNodeMappingInput
{
    public long NodeId { get; set; }
    public int SortOrder { get; set; }
}
```

- [ ] **Step 2: 创建 ProcessService**

关键方法：
- `GetNodeList / GetNodeAll / CreateNode / UpdateNode / DeleteNode` — 工艺节点 CRUD
- `GetGroupList / GetGroupById / CreateGroup / UpdateGroup / DeleteGroup` — 工艺路线 CRUD
- 创建/编辑工艺路线时同步维护 ProcessMapping（节点关联）和 ProcessNodeEquipment（节点设备关联）
- `GetGroupById` 返回包含节点列表和每个节点关联设备的详情

- [ ] **Step 3: 创建 ProcessAppService**

端点设计：
```
GET  /api/process/node-list          → 节点分页
GET  /api/process/node-all           → 节点全量下拉
POST /api/process/node               → 新增节点
PUT  /api/process/node/{id}          → 编辑节点
DELETE /api/process/node/{id}        → 删除节点

GET  /api/process/group-list         → 路线分页
GET  /api/process/group/{id}         → 路线详情（含节点）
POST /api/process/group              → 新增路线
PUT  /api/process/group/{id}         → 编辑路线
DELETE /api/process/group/{id}       → 删除路线
```

> Furion Dynamic API 的路由规则：方法名以 `Node` 开头和 `Group` 开头会自动分组。需要使用 `[ApiDescriptionSettings(Name = "xxx")]` 控制路由名或使用分拆为两个 AppService。

**推荐方案：** 拆分为 `ProcessNodeAppService` 和 `ProcessGroupAppService` 两个控制器，路由更清晰。

- [ ] **Step 4: 创建 SystemConfigService**

```csharp
public interface ISystemConfigService
{
    List<SystemParameterOutput> GetAllParameters();
    void UpdateParameter(string key, string value);
    List<WeighingBinConfigOutput> GetAllBins();
    void UpdateBin(long id, string name);
    void SeedDefaults(); // 初始化默认参数
}
```

默认参数：
- `MaxWeighingCapacity`: "50"（最大称量容量 kg）
- 6 个 WeighingBinConfig 记录（槽号 1-6，名称如"助剂1"~"助剂6"）

- [ ] **Step 5: 验证编译 + Commit**

```bash
cd Pocket.Server && dotnet build
git add -A && git commit -m "feat: add process and system config services"
```

---

## Task 4: 后端数据库迁移 + 种子数据

- [ ] **Step 1: 添加种子数据（系统参数 + 称量槽配置）**

在 `SeedDataService.Seed()` 中追加：
```csharp
private void SeedSystemConfig()
{
    // SystemParameter 种子数据
    var defaultParams = new[]
    {
        new { Key = "MaxWeighingCapacity", Value = "50", Desc = "最大称量容量(kg)" },
    };
    // ... 插入逻辑

    // WeighingBinConfig 种子数据
    for (int i = 1; i <= 6; i++)
    {
        // 插入槽号 i, 名称 "助剂{i}"
    }
}
```

- [ ] **Step 2: 创建迁移**

```bash
cd Pocket.Server
dotnet ef migrations Add MasterData --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
```

- [ ] **Step 3: 应用迁移**

```bash
dotnet ef database update --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
```

- [ ] **Step 4: 启动验证 Swagger**

确认以下 API 存在且可调用：
- Material CRUD
- Equipment CRUD
- Process Node/Group CRUD
- SystemConfig 参数和槽配置

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add master data migration and seed data"
```

---

## Task 5: 前端 — 物料管理 + 机台管理页面

**Files:**
- Create: `src/api/model/materialModel.ts`, `src/api/material.ts`
- Create: `src/api/model/equipmentModel.ts`, `src/api/equipment.ts`
- Create: `src/pages/master/material/index.vue`, `src/pages/master/material/components/MaterialForm.vue`
- Create: `src/pages/master/equipment/index.vue`, `src/pages/master/equipment/components/EquipmentForm.vue`
- Create: `src/router/modules/master.ts`

- [ ] **Step 1: 创建 Material API 类型 + API 文件**

`src/api/model/materialModel.ts`：
```typescript
export interface MaterialInfo {
  id: number;
  type: string;
  code: string;
  name: string;
  origin?: string;
  brand?: string;
  unit?: string;
  unitPrice: number;
  remark?: string;
  createdTime: string;
}

export interface MaterialQuery {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
  type?: string;
}

export interface MaterialForm {
  type: string;
  code: string;
  name: string;
  origin?: string;
  brand?: string;
  unit?: string;
  unitPrice: number;
  remark?: string;
}
```

`src/api/material.ts`：标准 CRUD 函数（getList, getById, getAll, create, update, remove）。

- [ ] **Step 2: 创建 Equipment API 类型 + API 文件**

同 Material 模式，字段更少。

- [ ] **Step 3: 创建物料管理页面**

`src/pages/master/material/index.vue`：
- `t-table` 列表
- 顶部搜索：类型下拉（染料/助剂/化学品）+ 关键词输入
- 新增/编辑弹窗 `MaterialForm.vue`
- 表单字段：物料类型下拉、编号、名称、产地、牌号、单位、单价、备注

- [ ] **Step 4: 创建机台管理页面**

`src/pages/master/equipment/index.vue`：
- `t-table` 列表
- 搜索：编号/名称
- 新增/编辑弹窗 `EquipmentForm.vue`：编号、名称、备注

- [ ] **Step 5: 创建路由模块**

`src/router/modules/master.ts`：
```typescript
import Layout from '@/layouts/index.vue';

export default [
  {
    path: '/master',
    component: Layout,
    redirect: '/master/material',
    name: 'master',
    meta: { title: { zh_CN: '主数据', en_US: 'Master Data' }, icon: 'server' },
    children: [
      {
        path: 'material',
        name: 'MasterMaterial',
        component: () => import('@/pages/master/material/index.vue'),
        meta: { title: { zh_CN: '物料管理', en_US: 'Materials' } },
      },
      {
        path: 'equipment',
        name: 'MasterEquipment',
        component: () => import('@/pages/master/equipment/index.vue'),
        meta: { title: { zh_CN: '机台管理', en_US: 'Equipment' } },
      },
      {
        path: 'process',
        name: 'MasterProcess',
        component: () => import('@/pages/master/process/index.vue'),
        meta: { title: { zh_CN: '工艺管理', en_US: 'Process' } },
      },
    ],
  },
];
```

- [ ] **Step 6: 验证 + Commit**

```bash
cd Pocket.Vue && npm run dev
```

确认侧边栏出现"主数据"菜单，物料和机台 CRUD 正常。

```bash
git add -A && git commit -m "feat: add material and equipment management pages"
```

---

## Task 6: 前端 — 工艺管理页面

**Files:**
- Create: `src/api/model/processModel.ts`, `src/api/process.ts`
- Create: `src/pages/master/process/index.vue`（Tab 切换：工艺节点 / 工艺路线）
- Create: `src/pages/master/process/components/ProcessNodeForm.vue`
- Create: `src/pages/master/process/components/ProcessGroupForm.vue`

- [ ] **Step 1: 创建 Process API 类型 + API 文件**

```typescript
// processModel.ts
export interface ProcessNodeInfo {
  id: number;
  sequence: number;
  code: string;
  name: string;
  remark?: string;
  equipmentIds: number[];
}

export interface ProcessGroupInfo {
  id: number;
  code: string;
  name: string;
  remark?: string;
  nodes: { nodeId: number; nodeName: string; sortOrder: number }[];
}

export interface ProcessGroupForm {
  code: string;
  name: string;
  remark?: string;
  nodeMappings: { nodeId: number; sortOrder: number }[];
}
```

- [ ] **Step 2: 创建工艺管理页面**

页面结构：
- 顶部 Tab 切换：「工艺节点」「工艺路线」
- **工艺节点 Tab**：
  - `t-table` 列表（顺序、编号、名称、关联设备）
  - 新增/编辑弹窗：顺序、编号、名称、备注、关联设备（多选下拉）
- **工艺路线 Tab**：
  - `t-table` 列表（编号、名称、节点链展示如"精练→染色→水洗"）
  - 新增/编辑弹窗：
    - 基本信息：编号、名称、备注
    - 节点选择：可拖拽排序的节点列表（从工艺节点库选择，设置顺序）
    - 保存时提交 nodeMappings

- [ ] **Step 3: 验证 + Commit**

确认工艺节点和路线的 CRUD 正常，路线详情能看到关联的节点。

```bash
git add -A && git commit -m "feat: add process management pages"
```

---

## Task 7: 集成测试 — P2 完整验证

- [ ] **Step 1: 启动前后端，验证以下功能**

- [ ] 物料管理：新增染料/助剂/化学品，列表筛选，编辑，删除
- [ ] 机台管理：新增/编辑/删除设备
- [ ] 工艺节点：新增节点，关联设备
- [ ] 工艺路线：新增路线，选择并排序节点，查看详情
- [ ] 系统参数：查看/修改参数值
- [ ] 称量槽配置：查看/修改槽名

- [ ] **Step 2: Final Commit**

```bash
git add -A && git commit -m "feat: complete P2 master data - material, equipment, process, system config"
```
