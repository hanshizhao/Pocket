# P5 质量成本 — 质检入库 + 消耗统计 + 数据报表

业务闭环：质检入库 → 消耗记录 → 成本自动核算 → 在线报表看板。

## 1. 质检入库 (WarehouseEntry)

### 数据模型

#### WarehouseEntry（质检入库明细）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| ContractId | long | 关联合同 |
| OrderNo | string | 订单编号 |
| ColorId | long | 关联 ContractColor.Id |
| ColorName | string | 色名 |
| RollFirstGrade | decimal | 卷筒一等品数量 |
| RollCount | decimal | 卷数 |
| GradedProduct | decimal? | 等级品数量 |
| SeparateFabric | decimal? | 另布数 |
| Rework | string? | 回修 |
| InternalTransfer | decimal? | 转内 |
| MillDowngrade | decimal? | 织厂降 |
| EdgeFabric | decimal? | 刀口布 |
| PendingRedye | decimal? | 待改染数量 |
| RedyeReason | string? | 待改染原因 |
| GradeReason | string? | 等级品原因 |
| OperatorName | string | 操作人 |
| EntryDate | DateTime | 入库日期 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | CreatedBy, CreatedTime, UpdatedBy, UpdatedTime |

### 业务规则

- 每次入库后自动更新 ContractColor 的累计数据：
  - `CumulativeTotal` += RollFirstGrade + GradedProduct + SeparateFabric + InternalTransfer + MillDowngrade + EdgeFabric
  - `CumulativeFirstGrade` += RollFirstGrade
  - 一等品率 = CumulativeFirstGrade / CumulativeTotal（百分比）
  - 当 CumulativeTotal >= DemandQty 时，CompletionStatus 更新为"已完结"
- 必须选择已审核的合同

### 并发控制

ContractColor 的累计数据更新使用乐观并发控制：
- ContractColor 实体添加 `RowVersion`（byte[]）字段
- EF Core 自动处理并发冲突，当多个入库记录同时更新同一颜色时，后提交的事务将收到 `DbUpdateConcurrencyException`
- 服务层捕获该异常后重试（最多 3 次）

### API

```
POST   /api/warehouse-entry              → 新增入库记录
GET    /api/warehouse-entry/list         → 分页查询（按合同、日期筛选）
GET    /api/warehouse-entry/{id}         → 详情
PUT    /api/warehouse-entry/{id}         → 修改入库记录（修改后自动重算累计数据）
GET    /api/warehouse-entry/daily-report → 每日质检汇总（按日期范围）
DELETE /api/warehouse-entry/{id}         → 删除（软删除）
```

### 前端页面

1. **质检入库页**
   - 先选合同（弹窗选择已审核合同）
   - 选颜色（从该合同的颜色列表中选择）
   - 自动显示颜色基本信息（客户、订单号、色名、要货数量、已入库量）
   - 填写质检数据（卷筒一等品、卷数、等级品、另布数等）
   - 保存

2. **入库记录列表页** — 按日期范围/合同筛选，显示所有入库记录

---

## 2. 消耗统计 (MaterialConsumption)

### 数据模型

#### MaterialConsumption（物料消耗记录）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| ColorId | long | 关联 ContractColor.Id |
| MaterialId | long | 关联物料 |
| MaterialPrice | decimal | 物料单价（记录时快照） |
| ConsumedQty | decimal | 消耗量 |
| OperatorName | string | 操作人 |
| CreatedTime | DateTime | 记录时间（自动） |
| IsDeleted | bool | 软删除 |

### 业务规则

- 消耗量必须 > 0
- 创建消耗记录前必须校验对应的合同已审核（Contract.Status == 3）
- 物料单价默认从物料主数据获取，可手动修改
- 保存后自动触发成本重算：`ContractColor.Cost` = SUM(该颜色所有消耗记录的 ConsumedQty × MaterialPrice) + ContractColor.OtherCost
- 支持消耗量调整（修正历史记录）

### API

```
POST   /api/consumption                  → 新增消耗记录（支持批量提交多个物料消耗）
GET    /api/consumption/list             → 按颜色查询消耗历史（传入 colorId）
PUT    /api/consumption/{id}             → 调整消耗量
DELETE /api/consumption/{id}             → 删除（软删除，删除后自动重算成本）
POST   /api/consumption/recalculate/{colorId} → 手动触发成本重算
GET    /api/consumption/cost-detail/{colorId} → 查看某颜色的成本明细（各物料消耗 × 单价）
```

### 前端页面

1. **消耗录入页**
   - 选合同 → 选颜色（弹窗选择已审核合同的某个颜色）
   - 自动显示颜色基本信息 + 已有消耗记录列表 + 当前成本
   - 搜索物料（从物料库搜索），添加到消耗列表
   - 填写消耗量（单价自动填充，可修改）
   - 批量保存

2. **消耗记录查看页** — 按颜色查看历史消耗 + 成本汇总饼图

---

## 3. 数据报表 (Dashboard)

在线报表看板，用 ECharts 图表 + 明细表格展示，替代老系统的 Excel 导出。

### 3.1 销售数据看板

**筛选条件：** 日期范围、客户（可选）、业务员（可选）

**图表区：**
- 订单量趋势（折线图：按日/周/月）
- 客户分布（饼图：按客户订单金额）
- 接单金额统计（柱状图：按月）

**明细表格：**

| 列 | 说明 |
|----|------|
| 订单编号 | Contract.OrderNo |
| 客户名称 | Contract.CustomerName |
| 规格 | Contract.Spec |
| 色名 | ContractColor.Name |
| 要货数量 | ContractColor.DemandQty |
| 预报价 | ContractColor.PreQuotePrice |
| 销售价 | ContractColor.OrderPrice |
| 接单日期 | Contract.CreatedTime |
| 累计入库 | ContractColor.CumulativeTotal |
| 累计一等品 | ContractColor.CumulativeFirstGrade |
| 成本 | ContractColor.Cost |
| 完结状态 | ContractColor.CompletionStatus |
| 排产状态 | ContractColor.SchedulingStatus |
| 最后入库时间 | WarehouseEntry 最大 EntryDate |

### 3.2 生产数据看板

**筛选条件：** 日期范围

**图表区：**
- 投坯量趋势（折线图：按日/周/月）
- 排产完成率（饼图：已排产 vs 未排产）
- 一等品率分布（柱状图：按合同颜色）

**明细表格：**

| 列 | 说明 |
|----|------|
| 接单日期 | Contract.CreatedTime |
| 交货期 | Contract.DeliveryDate |
| 订单编号 | Contract.OrderNo |
| 规格 | Contract.Spec |
| 坯布产地 | Contract.GreyFabricOrigin |
| 色名 | ContractColor.Name |
| 投坯数量 | ContractColor.InputQty |
| 克重 | Contract.GreyFabricWeight |
| 幅宽 | Contract.FinishedWidth |
| 客户 | Contract.CustomerName |
| 工艺流程 | Contract.ProcessFlow |

### 3.3 染料消耗分析

**筛选条件：** 日期范围、物料类型（可选）

**图表区：**
- 染料用量 TOP10（水平柱状图）
- 助剂消耗分布（饼图：按物料类型）
- 每日消耗趋势（折线图：按日）

**汇总表：** 物料名称 + 总消耗量(KG) + 总成本

**明细表格：**

| 列 | 说明 |
|----|------|
| 客户 | Contract.CustomerName |
| 订单编号 | Contract.OrderNo |
| 色名 | ContractColor.Name |
| 物料名称 | Material.Name |
| 消耗量 | MaterialConsumption.ConsumedQty |
| 单价 | MaterialConsumption.MaterialPrice |
| 小计 | ConsumedQty × MaterialPrice |
| 记录时间 | MaterialConsumption.CreatedTime |
| 操作人 | MaterialConsumption.OperatorName |

**成本维度：** 支持点击某个合同颜色，查看该颜色的成本构成饼图（各染料占比）

### API

```
GET /api/dashboard/sales-summary        → 销售汇总数据（图表用，返回聚合统计）
GET /api/dashboard/production-summary   → 生产汇总数据（图表用）
GET /api/dashboard/consumption-summary  → 消耗汇总数据（图表用）
GET /api/dashboard/sales-detail         → 销售明细（分页，支持筛选）
GET /api/dashboard/production-detail    → 生产明细（分页，支持筛选）
GET /api/dashboard/consumption-detail   → 消耗明细（分页，支持筛选）
GET /api/dashboard/cost-breakdown/{colorId} → 某颜色的成本构成明细
```

### 前端页面

- **报表中心页** — 三个 Tab（销售/生产/消耗）
- 每个 Tab：上方图表区（2-3 个 ECharts 图表） + 下方明细表格
- 顶部日期范围选择器 + 可选筛选条件
