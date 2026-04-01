# P3 销售流程 — 报价管理 + 合同管理 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现报价单全生命周期管理（创建→6步审批→完成）+ 合同管理（创建/从报价导入→审核），跑通报价→合同的销售流程。

**Architecture:** 报价和合同各为一组 Entity+Service+AppService。报价审批流通过状态机实现。合同支持从已完成报价导入。

**Tech Stack:** 同 P1

---

## File Structure

### Backend

```
Pocket.Server.EntityFramework.Core/
  Entities/
    Offer.cs, OfferItem.cs, OfferComment.cs
    Contract.cs, ContractColor.cs
  Configs/
    OfferConfig.cs, OfferItemConfig.cs, OfferCommentConfig.cs
    ContractConfig.cs, ContractColorConfig.cs

Pocket.Server.Application/
  Offer/
    Dtos/ (OfferCreateInput, OfferOutput, OfferItemOutput, OfferCommentOutput, OfferPriceInput, OfferReviewInput)
    Services/IOfferService.cs, OfferService.cs
    OfferAppService.cs
  Contract/
    Dtos/ (ContractInput, ContractOutput, ContractColorOutput, ContractImportOutput)
    Services/IContractService.cs, ContractService.cs
    ContractAppService.cs
```

### Frontend

```
src/
  api/model/offerModel.ts, contractModel.ts
  api/offer.ts, contract.ts
  pages/sales/offer/
    index.vue (列表，Tab 按状态)
    Create.vue (创建)
    Detail.vue (详情+审批)
    components/OfferItemForm.vue
  pages/sales/contract/
    index.vue (列表)
    Create.vue (创建/编辑)
    Detail.vue (详情)
    components/ContractColorForm.vue, ImportOfferDialog.vue
  router/modules/sales.ts
```

---

## Task 1: 后端实体 — Offer / OfferItem / OfferComment

**Files:**
- Create: 3 个实体 + 3 个配置
- Modify: `DefaultDbContext.cs`

- [ ] **Step 1: 创建 Offer 实体**

```csharp
public class Offer : BaseEntity
{
    public string OrderNo { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string? Breadth { get; set; }
    public string? LightSource { get; set; }
    public string? Remark { get; set; }
    public int Status { get; set; } = 0;

    public string? LabPriceUser { get; set; }
    public DateTime? LabPriceTime { get; set; }
    public string? SalerPriceUser { get; set; }
    public DateTime? SalerPriceTime { get; set; }
    public string? TechReviewUser { get; set; }
    public DateTime? TechReviewTime { get; set; }
    public string? SalerReviewUser { get; set; }
    public DateTime? SalerReviewTime { get; set; }
    public string? BossReviewUser { get; set; }
    public DateTime? BossReviewTime { get; set; }

    public List<OfferItem> Items { get; set; } = [];
    public List<OfferComment> Comments { get; set; } = [];
}
```

- [ ] **Step 2: 创建 OfferItem 实体**

```csharp
public class OfferItem : BaseEntity
{
    public long OfferId { get; set; }
    public string ColorName { get; set; } = string.Empty;
    public string? ColorSpec { get; set; }
    public decimal? ColorQuantity { get; set; }
    public string? ColorExample { get; set; }
    public decimal? LabPrice { get; set; }
    public decimal? SalerPrice { get; set; }

    public Offer? Offer { get; set; }
}
```

- [ ] **Step 3: 创建 OfferComment 实体**

```csharp
public class OfferComment
{
    public long Id { get; set; }
    public long OfferId { get; set; }
    public int Type { get; set; }  // 0技术退审 1销售退审 2总经理退审
    public string Content { get; set; } = string.Empty;
    public long UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public DateTime CreatedTime { get; set; } = DateTime.UtcNow;

    public Offer? Offer { get; set; }
}
```

- [ ] **Step 4: 创建 Fluent API 配置**

- Offer: OrderNo 唯一索引，全局过滤 IsDeleted
- OfferItem: OfferId 索引，级联删除跟随 Offer
- OfferComment: OfferId 索引

- [ ] **Step 5: 更新 DefaultDbContext + 验证编译 + Commit**

```bash
git add -A && git commit -m "feat: add offer entities"
```

---

## Task 2: 后端服务 — OfferService（审批流）

**Files:**
- Create: DTOs + IOfferService + OfferService + OfferAppService

- [ ] **Step 1: 创建 Offer DTOs**

关键 DTO：
```csharp
// OfferCreateInput.cs — 创建报价单
public class OfferCreateInput
{
    public string OrderNo { get; set; }
    public string CustomerName { get; set; }
    public string? Breadth { get; set; }
    public string? LightSource { get; set; }
    public string? Remark { get; set; }
    public List<OfferItemInput> Items { get; set; }
}

public class OfferItemInput
{
    public string ColorName { get; set; }
    public string? ColorSpec { get; set; }
    public decimal? ColorQuantity { get; set; }
    public string? ColorExample { get; set; }
}

// OfferPriceInput.cs — 报价（化验室/销售共用）
public class OfferPriceInput
{
    public long OfferId { get; set; }
    public List<OfferItemPriceInput> Items { get; set; }
}

public class OfferItemPriceInput
{
    public long ItemId { get; set; }
    public decimal Price { get; set; }
}

// OfferReviewInput.cs — 审核
public class OfferReviewInput
{
    public long OfferId { get; set; }
    public bool Approved { get; set; }
    public string? Comment { get; set; }  // 退审时必填
}
```

- [ ] **Step 2: 创建 OfferService**

核心业务逻辑 — 状态机：

```csharp
public class OfferService : IOfferService, ITransient
{
    private readonly IRepository<Offer> _repo;
    private readonly IRepository<OfferItem> _itemRepo;
    private readonly IRepository<OfferComment> _commentRepo;

    // 创建报价单 — Status = 0 (待化验室报价)
    public long Create(OfferCreateInput input) { ... }

    // 化验室报价 — Status 0→1, 记录 LabPriceUser/Time
    public void LabPrice(OfferPriceInput input) { ... }

    // 销售报价 — Status 1→2, 记录 SalerPriceUser/Time
    public void SalerPrice(OfferPriceInput input) { ... }

    // 技术审核 — 通过: Status 2→3, 退审: Status→0, 创建 Comment
    public void TechReview(OfferReviewInput input) { ... }

    // 销售审核 — 通过: Status 3→4, 退审: Status→1
    public void SalerReview(OfferReviewInput input) { ... }

    // 总经理审核 — 通过: Status 4→5(已完成), 退审: Status→3
    public void BossReview(OfferReviewInput input) { ... }

    // 分页查询 — 支持按状态筛选
    public PageOutput<OfferOutput> GetList(int pn, int ps, int? status, string? keyword) { ... }

    // 详情 — 含明细和审批意见
    public OfferOutput GetById(long id) { ... }
}
```

状态转换规则：
| 当前状态 | 操作 | 新状态 |
|---------|------|-------|
| 0 待化验室报价 | 化验室报价 | 1 待销售报价 |
| 1 待销售报价 | 销售报价 | 2 待技术审核 |
| 2 待技术审核 | 技术通过 | 3 待销售审核 |
| 2 待技术审核 | 技术退审 | 0 + Comment(type=0) |
| 3 待销售审核 | 销售通过 | 4 待总经理审核 |
| 3 待销售审核 | 销售退审 | 1 + Comment(type=1) |
| 4 待总经理审核 | 总经理通过 | 5 已完成 |
| 4 待总经理审核 | 总经理退审 | 3 + Comment(type=2) |

- [ ] **Step 3: 创建 OfferAppService**

```csharp
public class OfferAppService : IDynamicApiController
{
    // POST   /api/offer/post
    // GET    /api/offer/get-list?status=&keyword=
    // GET    /api/offer/get-by-id?id=
    // PUT    /api/offer/lab-price
    // PUT    /api/offer/saler-price
    // PUT    /api/offer/tech-review
    // PUT    /api/offer/saler-review
    // PUT    /api/offer/boss-review
}
```

- [ ] **Step 4: 验证编译 + Commit**

```bash
git add -A && git commit -m "feat: add offer service with approval workflow"
```

---

## Task 3: 后端实体 + 服务 — Contract / ContractColor

**Files:**
- Create: 2 个实体 + 2 个配置 + DTOs + Service + AppService
- Modify: `DefaultDbContext.cs`

- [ ] **Step 1: 创建 Contract 和 ContractColor 实体**

实体定义参照设计文档 Section 5.2 中的字段列表。Contract 约 60 个字段，ContractColor 约 20 个字段。

Fluent API 配置：
- Contract: OrderNo 唯一索引
- ContractColor: ContractId 索引，级联删除跟随 Contract
- Contract 与 ContractColor 一对多

- [ ] **Step 2: 创建 Contract DTOs**

```csharp
// ContractInput.cs — 创建/编辑合同（含颜色明细）
public class ContractInput
{
    public string CustomerOrderNo { get; set; }
    public string OrderNo { get; set; }
    public string CustomerName { get; set; }
    // ... 所有合同字段
    public List<ContractColorInput> Colors { get; set; }
}

public class ContractColorInput
{
    public string Name { get; set; }
    public string? Assessment { get; set; }
    public decimal? DemandQty { get; set; }
    public decimal? InputQty { get; set; }
    // ... 所有颜色字段
}
```

- [ ] **Step 3: 创建 ContractService**

关键方法：
```csharp
public interface IContractService
{
    PageOutput<ContractOutput> GetList(int pn, int ps, int? status, string? keyword);
    ContractOutput GetById(long id);
    long Create(ContractInput input);
    void Update(long id, ContractInput input);
    void Delete(long id);
    long ImportFromOffer(long offerId); // 从报价单导入
    void SalesApprove(long id);         // 销售审核 (Status 0→1)
    void ChiefApprove(long id);         // 总工审核 (Status 1→2)
    void ProductionApprove(long id);    // 生产审核 (Status 2→3)
}
```

`ImportFromOffer` 实现：
```
1. 加载已完成的报价单(Status==5)及其明细
2. 创建 Contract，映射字段：OrderNo, CustomerName, FinishedWidth, LightSource
3. 创建 ContractColor 列表，映射：Name←ColorName, PreQuotePrice←LabPrice, OrderPrice←SalerPrice, DemandQty←ColorQuantity
4. 保存并返回新合同 ID
```

- [ ] **Step 4: 创建 ContractAppService**

```
POST   /api/contract/post
POST   /api/contract/import-offer/{offerId}
GET    /api/contract/get-list
GET    /api/contract/get-by-id?id=
PUT    /api/contract/put
PUT    /api/contract/sales-approve?id=
PUT    /api/contract/chief-approve?id=
PUT    /api/contract/production-approve?id=
DELETE /api/contract/delete?id=
```

- [ ] **Step 5: 验证编译 + Commit**

```bash
git add -A && git commit -m "feat: add contract service with offer import"
```

---

## Task 4: 后端迁移 + 验证

- [ ] **Step 1: 创建迁移**

```bash
cd Pocket.Server
dotnet ef migrations Add SalesFlow --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
dotnet ef database update --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
```

- [ ] **Step 2: Swagger 验证**

确认报价和合同所有 API 可调用。

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add sales flow migration"
```

---

## Task 5: 前端 — 报价管理页面

**Files:**
- Create: `src/api/model/offerModel.ts`, `src/api/offer.ts`
- Create: `src/pages/sales/offer/index.vue`（列表）
- Create: `src/pages/sales/offer/Create.vue`（创建）
- Create: `src/pages/sales/offer/Detail.vue`（详情+审批）
- Create: `src/pages/sales/offer/components/OfferItemForm.vue`（颜色明细行）

- [ ] **Step 1: 创建 Offer API 类型和接口**

```typescript
// offerModel.ts
export interface OfferInfo {
  id: number;
  orderNo: string;
  customerName: string;
  breadth?: string;
  lightSource?: string;
  remark?: string;
  status: number; // 0-5
  statusText: string; // 计算属性：待化验室报价/...
  labPriceUser?: string;
  labPriceTime?: string;
  // ...其他审核人/时间
  items: OfferItemInfo[];
  comments: OfferCommentInfo[];
  createdTime: string;
}

// offer.ts
export function getOfferList(params: { pageNumber: number; pageSize: number; status?: number; keyword?: string }) { ... }
export function getOfferById(id: number) { ... }
export function createOffer(data: OfferCreateForm) { ... }
export function labPrice(data: OfferPriceForm) { ... }
export function salerPrice(data: OfferPriceForm) { ... }
export function techReview(data: OfferReviewForm) { ... }
export function salerReview(data: OfferReviewForm) { ... }
export function bossReview(data: OfferReviewForm) { ... }
```

- [ ] **Step 2: 创建报价列表页**

`index.vue`：
- 顶部 Tab 切换：待报价(0,1) / 待审核(2,3,4) / 已完成(5) / 全部
- `t-table` 列表：订单编号、客户、幅宽、光源、状态、创建时间
- 操作列：查看详情（跳转 Detail 页）、新建报价（跳转 Create 页）

- [ ] **Step 3: 创建报价创建页**

`Create.vue`：
- 表单：订单编号、客户名称、幅宽、光源、备注
- 颜色明细区：`OfferItemForm` 组件，动态添加/删除行
- 每行：色名、色样规格、要货数量、色样

- [ ] **Step 4: 创建报价详情页**

`Detail.vue`：
- 报价基本信息（只读）
- 颜色明细表格（显示 LabPrice / SalerPrice 列，根据状态可编辑）
- 审批操作区（根据状态和用户角色显示对应按钮）：
  - Status 0: 化验室可填写 LabPrice
  - Status 1: 销售可填写 SalerPrice
  - Status 2: 技术审核可通过/退审
  - Status 3: 销售审核可通过/退审
  - Status 4: 总经理审核可通过/退审
- 审批意见历史（退审记录列表）

- [ ] **Step 5: 验证 + Commit**

```bash
git add -A && git commit -m "feat: add offer management pages"
```

---

## Task 6: 前端 — 合同管理页面

**Files:**
- Create: `src/api/model/contractModel.ts`, `src/api/contract.ts`
- Create: `src/pages/sales/contract/index.vue`
- Create: `src/pages/sales/contract/Create.vue`
- Create: `src/pages/sales/contract/Detail.vue`
- Create: `src/pages/sales/contract/components/ContractColorForm.vue`
- Create: `src/pages/sales/contract/components/ImportOfferDialog.vue`

- [ ] **Step 1: 创建 Contract API 类型和接口**

标准 CRUD + `importFromOffer(offerId)` + `approve(id)`。

- [ ] **Step 2: 创建合同列表页**

`index.vue`：
- 状态筛选 Tab：未审核 / 已审核 / 全部
- 搜索：客户名称、订单编号
- 操作：新建合同、从报价导入、查看详情

- [ ] **Step 3: 创建合同创建/编辑页**

`Create.vue` — 大表单，使用 `t-collapse` 分组折叠：
- **基本信息**：客户单号、订单编号、客户名称、交货期、订单种类、业务员
- **产品规格**：规格、坯布产地、坯布克重、成品克重、投坯数量、成包数量
- **工艺质量**：安全规范、印染工艺、成品幅宽、对色光源、电脑测色...
- **物理指标**：断裂强力、撕破强力、皂洗牢度、缩水、摩擦、烘干、PH值、边中差
- **包装信息**：包装方式、纸管厚度、管内直径、塑料薄膜、成包卷数量
- **唛头标签**：唛头内容、唛头附件、标签、开剪等级、匹头条...
- **颜色明细**：`ContractColorForm` 动态添加颜色行

- [ ] **Step 4: 创建报价导入弹窗**

`ImportOfferDialog.vue`：
- 弹窗内显示已完成报价单列表（调用 `/api/offer/get-list?status=5`）
- 选择报价单后，自动填充合同表单字段和颜色明细
- 用户可在导入基础上修改后保存

- [ ] **Step 5: 创建合同详情页**

`Detail.vue`：
- 只读展示所有合同信息和颜色明细
- 审核操作按钮（未审核状态时显示）
- 颜色明细区域显示：累计入库、一等品率、完结状态（后续 P5 阶段会填充数据）

- [ ] **Step 6: 创建路由模块**

`src/router/modules/sales.ts`：
```typescript
import Layout from '@/layouts/index.vue';

export default [
  {
    path: '/sales',
    component: Layout,
    redirect: '/sales/offer',
    name: 'sales',
    meta: { title: { zh_CN: '销售管理', en_US: 'Sales' }, icon: 'cart' },
    children: [
      {
        path: 'offer',
        name: 'SalesOffer',
        component: () => import('@/pages/sales/offer/index.vue'),
        meta: { title: { zh_CN: '报价管理', en_US: 'Offers' } },
      },
      {
        path: 'offer/create',
        name: 'SalesOfferCreate',
        component: () => import('@/pages/sales/offer/Create.vue'),
        meta: { title: { zh_CN: '创建报价', en_US: 'Create Offer' }, hidden: true },
      },
      {
        path: 'offer/detail/:id',
        name: 'SalesOfferDetail',
        component: () => import('@/pages/sales/offer/Detail.vue'),
        meta: { title: { zh_CN: '报价详情', en_US: 'Offer Detail' }, hidden: true },
      },
      {
        path: 'contract',
        name: 'SalesContract',
        component: () => import('@/pages/sales/contract/index.vue'),
        meta: { title: { zh_CN: '合同管理', en_US: 'Contracts' } },
      },
      {
        path: 'contract/create',
        name: 'SalesContractCreate',
        component: () => import('@/pages/sales/contract/Create.vue'),
        meta: { title: { zh_CN: '创建合同', en_US: 'Create Contract' }, hidden: true },
      },
      {
        path: 'contract/detail/:id',
        name: 'SalesContractDetail',
        component: () => import('@/pages/sales/contract/Detail.vue'),
        meta: { title: { zh_CN: '合同详情', en_US: 'Contract Detail' }, hidden: true },
      },
    ],
  },
];
```

- [ ] **Step 7: 验证 + Commit**

测试完整流程：创建报价 → 化验室报价 → 销售报价 → 技术审核 → 销售审核 → 总经理审核 → 完成 → 导入为合同 → 合同审核。

```bash
git add -A && git commit -m "feat: add contract management pages with offer import"
```

---

## Task 7: 集成测试 — P3 完整验证

- [ ] 验证报价完整审批流程（6步 + 退审）
- [ ] 验证合同创建和从报价导入
- [ ] 验证合同审核
- [ ] 验证状态筛选和搜索功能

```bash
git add -A && git commit -m "feat: complete P3 sales flow - offer and contract management"
```
