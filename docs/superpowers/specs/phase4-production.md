# P4 生产流程 — 处方管理 + 生产计划 + 称料管理

围绕合同的生产行为，依赖处方、物料和机台数据。

## 1. 处方管理 (Formula)

### 数据模型

#### Formula（处方）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| OrderNo | string | 订单编号 |
| ColorId | long | 关联 ContractColor.Id |
| Customer | string? | 客户 |
| Spec | string? | 规格 |
| Shade | string? | 色位/纱支 |
| LightSource | string? | 对色光源 |
| BatchCount | string? | 缸数 |
| GreyFabric | string? | 配坯 |
| Equipment | string? | 设备 |
| Speed | string? | 车速 |
| Type | string | 处方类型（轧染/卷染/溢流） |
| Volume | decimal? | 毫升数 ml（轧染专用） |
| SemiContinuous | string? | 半续缸 |
| LevelingAgentTime | string? | 匀染剂时间 |
| MotherAlkali | string? | 母碱/冰醋酸 |
| InsurancePowder | string? | 保险粉/匀染剂 |
| FluePowder | string? | 烟道粉 |
| Catalyst | string? | 催化剂/修花剂 |
| FixingAgentTime | string? | 固色液时间 |
| AntiWrinkle | string? | 防皱油 |
| WhiteningAgent | string? | 化白条剂 |
| SampleRemark | string? | 仿样备注 |
| Rework | string? | 处方回修 |
| SampleApproval | string? | 仿样审核 |
| Status | int | 状态（0未完成 1已完成 2已使用） |
| CreatedBy | long? | 制表人ID（继承自 BaseEntity） |
| CreatedByName | string? | 制表人姓名（继承自 BaseEntity） |
| PostDate | DateTime | 提交日期 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | |

#### FormulaDye（打底液染料明细）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| FormulaId | long | 关联处方 |
| MaterialId | long | 关联物料 |
| Usage | decimal | 实际用量 |
| Concentration | decimal | 处方浓度（g/L 或 %/Kg） |
| OriginalConc | decimal? | 原始浓度（首次记录） |

#### FormulaAuxiliary（化助料明细）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| FormulaId | long | 关联处方 |
| MaterialId | long | 关联物料 |
| Usage | decimal | 用量 |

#### FormulaCorrection（处方系数修正）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| FormulaDyeId | long | 关联 FormulaDye |
| MaterialId | long | 关联物料 |
| Coefficient | decimal | 修正系数 |
| CorrectedConc | decimal | 修正后浓度 |
| Status | string? | 状态 |
| CreatedTime | DateTime | 创建时间 |

#### ProcessExecutionSheet（工艺执行单）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| FormulaId | long | 关联处方（一对一） |
| VacuumTemp | string? | 真空温度 |
| PHValue | string? | PH值 |
| MaterialQty | string? | 用量 |
| CombinedQty | string? | 用量综合 |
| LiquidQty | string? | 用量(液) |
| PostTreat1 | string? | 用后1 |
| PostTreat2 | string? | 用后2 |
| PostTreat3 | string? | 用后3 |
| EmptyMethod | string? | 放空方式 |
| Level | string? | 水平 |
| WaterPressure | string? | 水压 |
| OperatorName | string? | 操作人 |
| OperationDate | DateTime? | 操作日期 |

### 业务规则

- 创建处方必须先选择已审核的合同颜色
- 轧染类型：用量 = 浓度 × (毫升数 ÷ 1000)，修改毫升数时自动重算所有染料浓度
- 处方状态流转：未完成(0) → 已完成(1)（有染料用量>0时自动标记） → 已使用(2)（生产处方操作后）
- 支持从已有处方导入作为模板
- 已使用状态的处方可通过 FormulaCorrection 进行修正

### API

```
POST   /api/formula                      → 创建处方（含染料/化助料明细）
GET    /api/formula/list                 → 分页查询（按状态、订单号、客户筛选）
GET    /api/formula/{id}                 → 详情（含明细 + 工艺执行单）
PUT    /api/formula/{id}                 → 修改处方（调整染料/化助料，仅未完成/已完成状态）
POST   /api/formula/import/{sourceId}    → 从已有处方导入模板
PUT    /api/formula/{id}/use             → 标记为已使用（投入生产）
PUT    /api/formula/{id}/execution-sheet → 创建/修改工艺执行单
DELETE /api/formula/{id}                 → 软删除（仅未完成状态）
```

### 前端页面

1. **处方列表页** — 按状态筛选 + 搜索
2. **处方创建/编辑页**
   - 先选合同颜色（弹窗选择已审核合同的某个颜色）
   - 填写处方基本信息 + 处方类型
   - 动态添加染料明细行（从物料库搜索选择）+ 化助料明细行
   - 轧染类型自动计算：修改浓度→算用量，修改毫升数→重算全部浓度
3. **处方详情页** — 查看 + 操作（修改/投入生产/创建工艺执行单）
4. **处方导入弹窗** — 搜索已有处方，选择后作为模板复制

---

## 2. 生产计划 (ProductionPlan)

### 数据模型

#### ProductionPlan（生产计划项）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| PlanDate | DateTime | 计划日期 |
| ContractId | long | 关联合同 |
| ColorId | long | 关联 ContractColor.Id |
| CustomerName | string | 客户名称 |
| OrderNo | string | 订单编号 |
| Spec | string? | 规格 |
| ColorName | string | 色名 |
| DemandQty | decimal? | 要货数量 |
| InputQty | decimal | 投坯数量 |
| Remark | string? | 备注 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | |

### 业务规则

- 排产时自动将 ContractColor.SchedulingStatus 更新为"已排产"
- 同一颜色不可重复排产（除非先取消原计划）
- 按日期管理计划，支持查看历史计划
- 取消计划时恢复颜色为"未排产"

### API

```
GET    /api/production-plan/unscheduled-colors → 查询未排产的颜色（已审核合同）
POST   /api/production-plan                   → 创建计划（批量：选多个颜色 + 各自投坯数量）
GET    /api/production-plan/list              → 按日期查询计划列表
GET    /api/production-plan/{id}              → 计划详情
DELETE /api/production-plan/{id}              → 取消计划（恢复颜色为未排产）
```

### 前端页面

- **生产计划页**
  - 左侧：未排产颜色列表（从已审核合同加载，显示客户/订单/色名/要货数量）
  - 右侧：已选计划列表（可从左侧双击添加，填写投坯数量）
  - 选择计划日期后保存

---

## 3. 称料管理 (Weighing)

### 数据模型

#### WeighingRecord（称料记录）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| DocumentNo | string | 称料单号（自动生成，如 CL20260401001） |
| FormulaId | long | 关联处方 |
| ColorId | long | 关联 ContractColor.Id |
| DisplayQty | decimal? | 显示用量 |
| ActualQty | decimal | 实际用量 |
| OperatorId | long | 操作人ID |
| OperatorName | string | 操作人姓名 |
| Status | int | 状态（0已发送 1已接收 2已完成 -1终止 -9撤回 -88异常） |
| SubmitTime | DateTime | 发送时间 |
| CompleteTime | DateTime? | 完成时间 |
| IsDeleted | bool | 软删除 |

#### WeighingDetail（称料明细）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| DocumentNo | string | 关联称料单号 |
| MaterialId | long | 关联物料 |
| Concentration | decimal | 处方浓度 |
| PlannedQty | decimal | 计划用量 |
| ActualQty | decimal? | 实际称量 |

#### WeighingTask（助剂称量任务）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| WorkId | string | 工单号（自动生成） |
| OrderNo | string | 订单编号 |
| ColorId | long | 关联 ContractColor.Id |
| ColorName | string | 色名 |
| EquipmentName | string? | 设备名称 |
| PlanQty | decimal? | 计划数量 |
| BinQuantities | string | 6槽用量（JSON数组，如 [1.5, 0, 2.0, 0, 0.8, 0]） |
| Status | int | 状态 |
| OperatorId | long | 操作人ID |
| OperatorName | string | 操作人姓名 |
| PrintCount | int | 打印次数 |
| SubmitTime | DateTime | 提交时间 |
| IsDeleted | bool | 软删除 |

### 业务规则

- 称料记录从处方自动生成（提取处方中的染料明细），状态流转：已发送→已接收→已完成
- 助剂称量：6个槽位名称从 WeighingBinConfig 读取，总重量不超过 SystemParameter 中的 MaxWeighingCapacity
- 称料单号/工单号自动生成（格式：CL/ZZ + yyyyMMdd + 三位序号）
- 至少一个槽位用量 > 0 才能提交

### API

```
# 染料称料
GET    /api/weighing/list               → 称料记录分页查询（按状态筛选）
GET    /api/weighing/{id}               → 称料详情（含明细）
POST   /api/weighing/generate/{formulaId} → 根据处方生成称料单
PUT    /api/weighing/{id}/status        → 更新状态（接收/完成/终止/撤回）

# 助剂称量
POST   /api/weighing-task               → 创建助剂称量任务
GET    /api/weighing-task/list          → 分页查询
GET    /api/weighing-task/recent        → 最近15条工单
GET    /api/weighing-task/{id}          → 任务详情
POST   /api/weighing-task/{id}/print    → 获取打印数据（领料单）
```

### 前端页面

1. **称料记录列表页** — 按状态 Tab（已发送/已接收/已完成/全部），双击查看详情
2. **称料详情页** — 处方信息 + 染料称量明细表 + 状态操作按钮
3. **助剂称量页**
   - 选合同颜色（弹窗）
   - 填写设备名称、计划数量
   - 6个槽位用量输入（槽名从配置读取，总重量实时校验）
   - 保存/打印按钮
   - 下方显示最近15条工单
