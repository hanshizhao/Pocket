# P2 主数据 — 物料 + 机台 + 工艺管理

三个独立的 CRUD 模块，无相互依赖，为后续业务提供数据基础。

## 1. 物料管理 (Material)

### 数据模型

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| Type | string | 物料类型（染料/助剂/化学品） |
| Code | string | 物料编号（唯一） |
| Name | string | 物料名称 |
| Origin | string? | 产地 |
| Brand | string? | 牌号 |
| Unit | string? | 单位（kg/L） |
| UnitPrice | decimal | 单价 |
| Remark | string? | 备注 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | CreatedBy, CreatedTime, UpdatedBy, UpdatedTime |

### API

```
GET    /api/material/list           → 分页查询（支持按类型、名称搜索）
GET    /api/material/{id}           → 详情
GET    /api/material/all            → 全量下拉列表（不分页，供其他模块选择用）
POST   /api/material                → 新增
PUT    /api/material/{id}           → 修改
DELETE /api/material/{id}           → 软删除
```

### 前端页面

- **物料列表页** — 表格 + 搜索筛选（按类型/名称） + 新增/编辑弹窗
- 弹窗字段：物料类型（下拉）、编号、名称、产地、牌号、单位、单价、备注

---

## 2. 机台管理 (Equipment)

### 数据模型

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| Code | string | 机台编号（唯一） |
| Name | string | 机台名称（唯一） |
| Remark | string? | 备注 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | |

### API

```
GET    /api/equipment/list          → 分页查询（支持按编号、名称搜索）
GET    /api/equipment/{id}          → 详情
GET    /api/equipment/all           → 全量下拉列表
POST   /api/equipment               → 新增
PUT    /api/equipment/{id}          → 修改
DELETE /api/equipment/{id}          → 软删除
```

### 前端页面

- **机台列表页** — 表格 + 搜索 + 新增/编辑弹窗

---

## 3. 工艺管理 (Process)

### 数据模型

#### ProcessNode（工艺节点）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| Sequence | int | 节点顺序 |
| Code | string | 节点编号（唯一） |
| Name | string | 节点名称（如：精练、染色、水洗、定型） |
| Remark | string? | 备注 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | |

#### ProcessGroup（工艺路线）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| Code | string | 工艺编号（唯一） |
| Name | string | 工艺名称 |
| Remark | string? | 备注 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | |

#### ProcessMapping（路线-节点 多对多）

| 字段 | 类型 | 说明 |
|------|------|------|
| ProcessGroupId | long | 工艺路线ID |
| ProcessNodeId | long | 工艺节点ID |
| SortOrder | int | 节点在路线中的排序 |

#### ProcessNodeEquipment（节点-设备 多对多）

| 字段 | 类型 | 说明 |
|------|------|------|
| ProcessNodeId | long | 工艺节点ID |
| EquipmentId | long | 机台ID |

### 业务规则

- 工艺路线由多个工艺节点按顺序组成（如：精练→染色→水洗→定型）
- 每个节点可关联多台设备（表示该步骤可在哪些机台上执行）
- 编号和名称唯一

### API

```
# 工艺节点
GET    /api/process-node/get-list       → 分页查询
GET    /api/process-node/get-by-id?id=  → 详情
GET    /api/process-node/get-all        → 全量下拉列表
POST   /api/process-node/post           → 新增
PUT    /api/process-node/put            → 修改
DELETE /api/process-node/delete?id=     → 软删除

# 工艺路线
GET    /api/process-group/get-list      → 分页查询
GET    /api/process-group/get-by-id?id= → 详情（含节点列表 + 每个节点的设备列表）
POST   /api/process-group/post          → 新增（含节点选择和排序）
PUT    /api/process-group/put           → 修改（含节点选择和排序）
DELETE /api/process-group/delete?id=    → 软删除
```

### 前端页面

- **工艺节点列表页** — 标准 CRUD 表格
- **工艺路线列表页** — 标准 CRUD + 路线编辑页
  - 路线编辑页：基本信息 + 拖拽排序选择节点 + 每个节点可关联设备

---

## 4. 系统参数配置

### 数据模型

#### SystemParameter（系统参数）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 主键 |
| Key | string | 参数键（唯一，如 MaxWeighingCapacity） |
| Value | string | 参数值 |
| Description | string? | 说明 |

#### WeighingBinConfig（称量槽配置）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 主键 |
| BinNumber | int | 槽号（1-6） |
| Name | string | 槽名称 |

### API

```
GET    /api/system-parameter/list   → 全部参数
PUT    /api/system-parameter/{key}  → 修改参数值

GET    /api/weighing-bin-config/list → 全部槽配置
PUT    /api/weighing-bin-config/{id} → 修改槽配置
```

### 说明

这两个是 P4 称料模块的前置配置。P2 阶段只需建表和简单管理页面，可在系统管理菜单下放置。

---

## 数据库索引规范

所有高频查询字段需建立索引，在各实体的 EF Core Fluent API 配置中添加：
- Material: 复合索引 `(Type, Name)` 用于按类型+名称搜索
- Equipment: `Code` 唯一索引, `Name` 唯一索引
- ProcessNode: `Code` 唯一索引, `Name` 唯一索引
- ProcessGroup: `Code` 唯一索引, `Name` 唯一索引
- ProductionPlan: `(ContractId, ColorId)` 复合唯一索引，防止重复排产
- WarehouseEntry: `(ColorId, EntryDate)` 复合索引，支持按颜色+日期查询
- MaterialConsumption: `ColorId` 索引，支持按颜色汇总成本
