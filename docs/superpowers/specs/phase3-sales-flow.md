# P3 销售流程 — 报价管理 + 合同管理

核心业务起点，报价完成后可导入生成合同。

## 1. 报价管理 (Offer)

### 数据模型

#### Offer（报价单）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| OrderNo | string | 订单编号（唯一） |
| CustomerName | string | 客户名称 |
| Breadth | string? | 成品幅宽 |
| LightSource | string? | 对色光源 |
| Remark | string? | 备注 |
| Status | int | 状态（见审批流程） |
| LabPriceUser | string? | 化验室报价人 |
| LabPriceTime | DateTime? | 化验室报价时间 |
| SalerPriceUser | string? | 销售报价人 |
| SalerPriceTime | DateTime? | 销售报价时间 |
| TechReviewUser | string? | 技术审核人 |
| TechReviewTime | DateTime? | 技术审核时间 |
| SalerReviewUser | string? | 销售审核人 |
| SalerReviewTime | DateTime? | 销售审核时间 |
| BossReviewUser | string? | 总经理审核人 |
| BossReviewTime | DateTime? | 总经理审核时间 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | CreatedBy, CreatedTime, UpdatedBy, UpdatedTime |

#### OfferItem（报价明细）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| OfferId | long | 关联报价单 |
| ColorName | string | 色名 |
| ColorSpec | string? | 色样规格 |
| ColorQuantity | decimal? | 要货数量 |
| ColorExample | string? | 色样 |
| LabPrice | decimal? | 化验室报价 |
| SalerPrice | decimal? | 销售报价 |

#### OfferComment（审批意见）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| OfferId | long | 关联报价单 |
| Type | int | 类型（0技术退审 1销售退审 2总经理退审） |
| Content | string | 退审意见 |
| UserId | long | 操作人ID |
| UserName | string | 操作人姓名 |
| CreatedTime | DateTime | 操作时间 |

### 审批流程

```
待化验室报价(0) → 待销售报价(1) → 待技术审核(2) → 待销售审核(3) → 待总经理审核(4) → 已完成(5)
                                        ↓ 退审(6)        ↓ 退审(7)        ↓ 退审(8)
                                     退回化验室        退回销售报价      退回销售审核
```

每个审批环节：
- **通过**：状态推进到下一步，记录审核人和时间
- **退审**：创建 OfferComment 记录，状态回到指定步骤

### API

```
POST   /api/offer                        → 创建报价单（含明细）
GET    /api/offer/list                   → 分页查询（支持按状态、客户名称、订单编号筛选）
GET    /api/offer/{id}                   → 详情（含明细 + 审批意见）
PUT    /api/offer/{id}                   → 修改报价单（仅未提交状态）
PUT    /api/offer/{id}/lab-price         → 化验室报价（填写每个颜色明细的 LabPrice）
PUT    /api/offer/{id}/saler-price       → 销售报价（填写每个颜色明细的 SalerPrice）
PUT    /api/offer/{id}/tech-review       → 技术审核（通过/退审 + 退审意见）
PUT    /api/offer/{id}/saler-review      → 销售审核（通过/退审 + 退审意见）
PUT    /api/offer/{id}/boss-review       → 总经理审核（通过/退审 + 退审意见）
DELETE /api/offer/{id}                   → 删除（软删除，仅未提交状态）
```

### 前端页面

1. **报价单列表页** — 按 Tab 切换状态（待报价/待审核/已完成/全部），支持搜索
2. **报价单创建页** — 表单（客户信息） + 可动态添加/删除颜色明细行
3. **报价单详情页** — 查看明细 + 当前状态对应的审批操作按钮 + 退审意见记录

---

## 2. 合同管理 (Contract)

### 数据模型

#### Contract（合同）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| CustomerOrderNo | string | 客户单号 |
| OrderNo | string | 订单编号（唯一） |
| CustomerName | string | 客户名称 |
| Spec | string? | 产品规格 |
| DeliveryDate | string? | 交货期 |
| OrderCategory | string? | 订单种类 |
| GreyFabricOrigin | string? | 坯布产地 |
| GreyFabricWeight | string? | 坯布克重 |
| FinishedWeight | string? | 成品克重 |
| GreyFabricQty | decimal? | 投坯数量 |
| GreyFabricRemark | string? | 投坯备注 |
| PackageQty | decimal? | 成包数量 |
| SafetyStandard | string? | 安全规范 |
| DyeingProcess | string? | 印染工艺 |
| FinishedWidth | string? | 成品幅宽 |
| LightSource | string? | 对色光源 |
| ComputerColor | string? | 电脑测色 |
| OverflowTolerance | string? | 溢短装 |
| QuantitySettle | string? | 数量结算 |
| FunctionalFinish | string? | 功能整理 |
| Requirements | string? | 要求 |
| InspectionMethod | string? | 检测方法 |
| TensileStrength | string? | 断裂强力 |
| TearStrength | string? | 撕破强力 |
| WashFastness | string? | 皂洗牢度 |
| Shrinkage | string? | 缩水 |
| RubFastness | string? | 摩擦 |
| Drying | string? | 烘干 |
| PHValue | string? | PH值 |
| EdgeDiff | string? | 边中差 |
| OtherRequirements | string? | 其他要求 |
| PackageMethod | string? | 包装方式 |
| TubeThickness | string? | 纸管厚度 |
| TubeInnerDiameter | string? | 管内直径 |
| PlasticFilm | string? | 塑料薄膜 |
| RollPerPackage | string? | 成包卷数量 |
| MarkContent | string? | 唛头内容 |
| MarkAttachment | string? | 唛头附件 |
| Label | string? | 标签 |
| CutGrade | string? | 开剪等级 |
| ShipSample | string? | 取船样/卷内 |
| PieceStrip | string? | 匹头条 |
| ContractRemark | string? | 合同备注 |
| ProcessFlow | string? | 工艺流程 |
| InspectionItems | string? | 检测项目 |
| Status | int | 状态（见下方状态流转） |
| SalesReviewer | string? | 销售审核人 |
| SalesReviewTime | DateTime? | 销售审核时间 |
| ChiefReviewer | string? | 总工审核人 |
| ChiefReviewTime | DateTime? | 总工审核时间 |
| ProductionReviewer | string? | 生产审核人 |
| ProductionReviewTime | DateTime? | 生产审核时间 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | |

Contract 状态流转：
- 0: 未审核 → 销售审核通过 → 1
- 1: 销售已审 → 总工审核通过 → 2
- 2: 总工已审 → 生产审核通过 → 3（已审核）
- 任一级可退审回上一级

#### ContractColor（合同颜色）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| ContractId | long | 关联合同 |
| Name | string | 色/花名称 |
| Assessment | string? | 色评 |
| DemandQty | decimal? | 要货数量 |
| InputQty | decimal? | 投坯数量 |
| Unit | string? | 单位 |
| ShadeExample | string? | 色光样 |
| ConfirmSampleNo | string? | 确认样编号 |
| HandFeelSample | string? | 手感样 |
| PreQuotePrice | decimal? | 预报价 |
| OrderPrice | decimal? | 销售报价/接单价格 |
| Cost | decimal? | 实际成本（由消耗统计自动计算） |
| SchedulingStatus | string | 排产情况（未排产/已排产） |
| CumulativeTotal | decimal? | 累计总入库 |
| CumulativeFirstGrade | decimal? | 累计一等品 |
| CompletionStatus | string | 完结情况（未完结/已完结） |
| Elongation | decimal? | 伸长率 |
| OtherCost | decimal? | 其他费用 |
| IsDeleted | bool | 软删除 |

### API

```
POST   /api/contract                     → 创建合同（含颜色明细）
POST   /api/contract/import-offer/{offerId} → 从报价单导入生成合同
GET    /api/contract/list                → 分页查询（按状态筛选）
GET    /api/contract/{id}                → 详情（含颜色明细）
PUT    /api/contract/{id}                → 修改（仅未审核状态）
PUT    /api/contract/{id}/sales-approve    → 销售审核
PUT    /api/contract/{id}/chief-approve    → 总工审核
PUT    /api/contract/{id}/production-approve → 生产审核
DELETE /api/contract/{id}                → 删除（软删除，仅未审核状态）
```

### 前端页面

1. **合同列表页** — 状态筛选（未审核/已审核）+ 搜索（客户/订单号）
2. **合同创建/编辑页** — 大表单，分组折叠：
   - 基本信息（客户、订单号、交货期...）
   - 产品规格（规格、坯布、成品克重...）
   - 物理指标（断裂强力、撕破强力、皂洗牢度...）
   - 包装信息（包装方式、纸管...）
   - 唛头标签（唛头、标签、开剪等级...）
   - 颜色明细（动态添加颜色行）
3. **合同详情页** — 只读查看 + 审核操作按钮
4. **报价导入弹窗** — 选择已完成的报价单，自动填充字段和颜色明细

---

## 报价→合同数据流转

从已完成的报价单导入时自动映射：

```
Offer.OrderNo          → Contract.OrderNo
Offer.CustomerName     → Contract.CustomerName
Offer.Breadth          → Contract.FinishedWidth
Offer.LightSource      → Contract.LightSource
OfferItem.ColorName    → ContractColor.Name
OfferItem.LabPrice     → ContractColor.PreQuotePrice
OfferItem.SalerPrice   → ContractColor.OrderPrice
OfferItem.ColorQuantity → ContractColor.DemandQty
```
