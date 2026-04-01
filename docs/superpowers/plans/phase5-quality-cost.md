# P5 质量成本 — 质检入库 + 消耗统计 + 数据报表 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 闭环业务流程：质检入库 → 物料消耗记录 → 成本自动核算 → 在线报表看板（ECharts）。

**Architecture:** 入库记录触发 ContractColor 累计数据回写。消耗记录触发成本自动重算。报表从合同/颜色/入库/消耗多表聚合查询，返回汇总+明细。

**Tech Stack:** 同 P1 + ECharts 5

---

## File Structure

### Backend

```
Pocket.Server.EntityFramework.Core/
  Entities/
    WarehouseEntry.cs
    MaterialConsumption.cs
  Configs/
    WarehouseEntryConfig.cs
    MaterialConsumptionConfig.cs

Pocket.Server.Application/
  Warehouse/
    Dtos/ (WarehouseEntryInput, WarehouseEntryOutput, DailyReportOutput)
    Services/IWarehouseService.cs, WarehouseService.cs
    WarehouseAppService.cs
  Consumption/
    Dtos/ (ConsumptionInput, ConsumptionOutput, CostDetailOutput)
    Services/IConsumptionService.cs, ConsumptionService.cs
    ConsumptionAppService.cs
  Dashboard/
    Dtos/ (SalesSummary, ProductionSummary, ConsumptionSummary, DashboardDetail)
    Services/IDashboardService.cs, DashboardService.cs
    DashboardAppService.cs
```

### Frontend

```
src/
  api/model/warehouseModel.ts, consumptionModel.ts, dashboardModel.ts
  api/warehouse.ts, consumption.ts, dashboard.ts
  pages/quality/warehouse/ (质检入库页 + 记录列表)
  pages/quality/consumption/ (消耗录入页 + 记录查看)
  pages/quality/dashboard/ (报表中心，3个Tab + ECharts)
  router/modules/quality.ts
```

---

## Task 1: 后端实体 — WarehouseEntry + MaterialConsumption

**Files:**
- Create: 2 个实体 + 2 个配置
- Modify: `DefaultDbContext.cs`

- [ ] **Step 1: 创建 WarehouseEntry 实体**

```csharp
public class WarehouseEntry : BaseEntity
{
    public long ContractId { get; set; }
    public string OrderNo { get; set; } = string.Empty;
    public long ColorId { get; set; }
    public string ColorName { get; set; } = string.Empty;

    public decimal RollFirstGrade { get; set; }
    public decimal RollCount { get; set; }
    public decimal? GradedProduct { get; set; }
    public decimal? SeparateFabric { get; set; }
    public string? Rework { get; set; }
    public decimal? InternalTransfer { get; set; }
    public decimal? MillDowngrade { get; set; }
    public decimal? EdgeFabric { get; set; }
    public decimal? PendingRedye { get; set; }
    public string? RedyeReason { get; set; }
    public string? GradeReason { get; set; }
    public string OperatorName { get; set; } = string.Empty;
    public DateTime EntryDate { get; set; } = DateTime.UtcNow;

    public Contract? Contract { get; set; }
    public ContractColor? Color { get; set; }
}
```

- [ ] **Step 2: 创建 MaterialConsumption 实体**

```csharp
public class MaterialConsumption : BaseEntity
{
    public long ColorId { get; set; }
    public long MaterialId { get; set; }
    public decimal MaterialPrice { get; set; }
    public decimal ConsumedQty { get; set; }
    public string? OperatorName { get; set; }

    public ContractColor? Color { get; set; }
    public Material? Material { get; set; }
}
```
Note: OperatorName is now optional since BaseEntity provides CreatedByName. The service can use either CreatedByName or keep OperatorName for backward compatibility during the transition.

- [ ] **Step 3: 创建配置 + 更新 DbContext + 验证编译 + Commit**

配置要点：
- WarehouseEntry: ContractId + ColorId 复合索引，EntryDate 索引
- MaterialConsumption: ColorId 索引，全局查询过滤器 IsDeleted

```bash
git add -A && git commit -m "feat: add warehouse entry and consumption entities"
```

---

## Task 2: 后端服务 — WarehouseService（含自动回写）

- [ ] **Step 1: 创建 WarehouseEntry DTOs**

```csharp
public class WarehouseEntryInput
{
    public long ContractId { get; set; }
    public long ColorId { get; set; }
    public decimal RollFirstGrade { get; set; }
    public decimal RollCount { get; set; }
    public decimal? GradedProduct { get; set; }
    public decimal? SeparateFabric { get; set; }
    public string? Rework { get; set; }
    public decimal? InternalTransfer { get; set; }
    public decimal? MillDowngrade { get; set; }
    public decimal? EdgeFabric { get; set; }
    public decimal? PendingRedye { get; set; }
    public string? RedyeReason { get; set; }
    public string? GradeReason { get; set; }
}

public class WarehouseEntryOutput
{
    public long Id { get; set; }
    public long ContractId { get; set; }
    public string OrderNo { get; set; }
    public long ColorId { get; set; }
    public string ColorName { get; set; }
    public decimal RollFirstGrade { get; set; }
    public decimal RollCount { get; set; }
    // ... 所有字段
    public string OperatorName { get; set; }
    public DateTime EntryDate { get; set; }
}

public class DailyReportOutput
{
    public DateTime Date { get; set; }
    public List<WarehouseEntryOutput> Entries { get; set; }
    public decimal TotalFirstGrade { get; set; }
    public decimal TotalGraded { get; set; }
}
```

- [ ] **Step 2: 创建 WarehouseService — 核心自动回写逻辑**

```csharp
public class WarehouseService : IWarehouseService, ITransient
{
    private readonly IRepository<WarehouseEntry> _repo;
    private readonly IRepository<ContractColor> _colorRepo;

    public void Create(WarehouseEntryInput input)
    {
        // 1. 校验合同已审核
        var color = _colorRepo.Find(input.ColorId)
            ?? throw Oops.Oh("合同颜色不存在");

        // 2. 创建入库记录
        var entry = new WarehouseEntry { /* 映射字段 */ };
        _repo.Insert(entry);

        // 3. 回写 ContractColor 累计数据
        UpdateColorCumulative(input.ColorId);
    }

    // 注意：ContractColor 实体需要添加 RowVersion（byte[]）字段以支持乐观并发控制
    private void UpdateColorCumulative(long colorId)
    {
        int retries = 3;
        while (retries-- > 0)
        {
            try
            {
                var color = _colorRepo.AsQueryable().FirstOrDefault(c => c.Id == colorId);
                var entries = _repo.AsQueryable()
                    .Where(e => e.ColorId == colorId && !e.IsDeleted).ToList();

                color.CumulativeTotal = entries.Sum(e =>
                    e.RollFirstGrade + (e.GradedProduct ?? 0) +
                    (e.SeparateFabric ?? 0) + (e.InternalTransfer ?? 0) +
                    (e.MillDowngrade ?? 0) + (e.EdgeFabric ?? 0));
                color.CumulativeFirstGrade = entries.Sum(e => e.RollFirstGrade);

                if (color.CumulativeTotal > 0 && color.DemandQty > 0 &&
                    color.CumulativeTotal >= color.DemandQty)
                    color.CompletionStatus = "已完结";
                else
                    color.CompletionStatus = "未完结";

                _colorRepo.Update(color);
                return; // 成功则退出
            }
            catch (DbUpdateConcurrencyException)
            {
                // 乐观并发冲突，重试
                if (retries == 0) throw;
            }
        }
    }

    // 分页查询、详情、每日汇总...

    public void Delete(long id)
    {
        var entry = _repo.Find(id) ?? throw Oops.Oh("入库记录不存在");
        var colorId = entry.ColorId;

        entry.IsDeleted = true;
        _repo.Update(entry);

        // 删除后重新计算累计数据
        UpdateColorCumulative(colorId);
    }
}
```

- [ ] **Step 3: 创建 WarehouseAppService + 验证编译 + Commit**

```
POST   /api/warehouse/post
GET    /api/warehouse/list
GET    /api/warehouse/get-by-id?id=
PUT    /api/warehouse/put                 → 修改入库记录（修改后自动重算累计数据）
GET    /api/warehouse/daily-report?startDate=&endDate=
DELETE /api/warehouse/delete?id=
```

```bash
git add -A && git commit -m "feat: add warehouse service with auto cumulative update"
```

---

## Task 3: 后端服务 — ConsumptionService（含成本自动核算）

- [ ] **Step 1: 创建 Consumption DTOs**

```csharp
public class ConsumptionInput
{
    public long ColorId { get; set; }
    public List<ConsumptionItemInput> Items { get; set; }
}

public class ConsumptionItemInput
{
    public long MaterialId { get; set; }
    public decimal ConsumedQty { get; set; }
    public decimal? MaterialPrice { get; set; }  // 不填则从物料主数据获取
}

public class ConsumptionOutput
{
    public long Id { get; set; }
    public long ColorId { get; set; }
    public long MaterialId { get; set; }
    public string MaterialName { get; set; }
    public decimal MaterialPrice { get; set; }
    public decimal ConsumedQty { get; set; }
    public string OperatorName { get; set; }
    public DateTime CreatedTime { get; set; }
}

public class CostDetailOutput
{
    public long ColorId { get; set; }
    public decimal TotalCost { get; set; }
    public List<CostItem> Items { get; set; }
}

public class CostItem
{
    public string MaterialName { get; set; }
    public decimal ConsumedQty { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal Subtotal { get; set; }
}
```

- [ ] **Step 2: 创建 ConsumptionService — 核心成本核算逻辑**

```csharp
public class ConsumptionService : IConsumptionService, ITransient
{
    private readonly IRepository<MaterialConsumption> _repo;
    private readonly IRepository<Material> _materialRepo;
    private readonly IRepository<ContractColor> _colorRepo;

    public void Create(ConsumptionInput input)
    {
        // 校验合同已审核
        var color = _colorRepo.Find(input.ColorId)
            ?? throw Oops.Oh("合同颜色不存在");
        var contract = _contractRepo.Find(color.ContractId);
        if (contract == null || contract.Status != 3)
            throw Oops.Oh("合同未审核，无法录入消耗记录");

        foreach (var item in input.Items)
        {
            if (item.ConsumedQty <= 0) continue;

            var material = _materialRepo.Find(item.MaterialId)
                ?? throw Oops.Oh("物料不存在");

            _repo.Insert(new MaterialConsumption
            {
                ColorId = input.ColorId,
                MaterialId = item.MaterialId,
                MaterialPrice = item.MaterialPrice ?? material.UnitPrice,
                ConsumedQty = item.ConsumedQty,
                OperatorName = UserManager.UserName
            });
        }

        // 自动重算成本
        RecalculateCost(input.ColorId);
    }

    public void RecalculateCost(long colorId)
    {
        var records = _repo.AsQueryable()
            .Where(r => r.ColorId == colorId && !r.IsDeleted).ToList();

        var totalCost = records.Sum(r => r.ConsumedQty * r.MaterialPrice);

        var color = _colorRepo.Find(colorId);
        color.Cost = totalCost + (color.OtherCost ?? 0);
        _colorRepo.Update(color);
    }

    // 其他方法：按颜色查询、调整消耗量、删除（触发重算）、成本明细
}
```

- [ ] **Step 3: 创建 ConsumptionAppService + 验证编译 + Commit**

```
POST   /api/consumption/post
GET    /api/consumption/list?colorId=
PUT    /api/consumption/put
DELETE /api/consumption/delete?id=
POST   /api/consumption/recalculate?colorId=
GET    /api/consumption/cost-detail?colorId=
```

```bash
git add -A && git commit -m "feat: add consumption service with auto cost calculation"
```

---

## Task 4: 后端服务 — DashboardService（报表聚合查询）

- [ ] **Step 1: 创建 Dashboard DTOs**

```csharp
// 销售汇总
public class SalesSummary
{
    public int TotalContracts { get; set; }
    public decimal TotalOrderAmount { get; set; }
    public List<MonthlyCount> MonthlyTrend { get; set; }
    public List<CustomerDistribution> CustomerDist { get; set; }
}

public class MonthlyCount { public string Month { get; set; } public int Count { get; set; } public decimal Amount { get; set; } }
public class CustomerDistribution { public string Customer { get; set; } public decimal Amount { get; set; } }

// 生产汇总
public class ProductionSummary
{
    public int ScheduledCount { get; set; }
    public int UnscheduledCount { get; set; }
    public List<DailyInput> DailyInputTrend { get; set; }
}

public class DailyInput { public string Date { get; set; } public decimal Qty { get; set; } }

// 消耗汇总
public class ConsumptionSummary
{
    public List<MaterialTop> TopMaterials { get; set; }
    public List<DailyConsumption> DailyTrend { get; set; }
}

public class MaterialTop { public string MaterialName { get; set; } public decimal TotalQty { get; set; } }
public class DailyConsumption { public string Date { get; set; } public decimal Qty { get; set; } }

// 明细行
// 销售明细
public class SalesDetailRow
{
    public string OrderNo { get; set; }
    public string Customer { get; set; }
    public string? Spec { get; set; }
    public string ColorName { get; set; }
    public decimal? DemandQty { get; set; }
    public decimal? PreQuotePrice { get; set; }
    public decimal? OrderPrice { get; set; }
    public DateTime CreatedTime { get; set; }
    public decimal? CumulativeTotal { get; set; }
    public decimal? CumulativeFirstGrade { get; set; }
    public decimal? Cost { get; set; }
    public string CompletionStatus { get; set; }
    public string SchedulingStatus { get; set; }
    public DateTime? LastWarehouseTime { get; set; }
}

// 生产明细
public class ProductionDetailRow
{
    public DateTime CreatedTime { get; set; }
    public string? DeliveryDate { get; set; }
    public string OrderNo { get; set; }
    public string? Spec { get; set; }
    public string? GreyFabricOrigin { get; set; }
    public string ColorName { get; set; }
    public decimal? InputQty { get; set; }
    public string? GreyFabricWeight { get; set; }
    public string? FinishedWidth { get; set; }
    public string Customer { get; set; }
    public string? ProcessFlow { get; set; }
}

// 消耗明细
public class ConsumptionDetailRow
{
    public string Customer { get; set; }
    public string OrderNo { get; set; }
    public string ColorName { get; set; }
    public string MaterialName { get; set; }
    public decimal ConsumedQty { get; set; }
    public decimal MaterialPrice { get; set; }
    public decimal Subtotal { get; set; }
    public DateTime CreatedTime { get; set; }
    public string OperatorName { get; set; }
}
```

- [ ] **Step 2: 创建 DashboardService — 聚合查询**

```csharp
public class DashboardService : IDashboardService, ITransient
{
    // 从 Contract + ContractColor 聚合销售数据
    public SalesSummary GetSalesSummary(DateTime? start, DateTime? end) { ... }

    // 从 ContractColor 聚合生产数据
    public ProductionSummary GetProductionSummary(DateTime? start, DateTime? end) { ... }

    // 从 MaterialConsumption 聚合消耗数据
    public ConsumptionSummary GetConsumptionSummary(DateTime? start, DateTime? end, string? materialType) { ... }

    // 明细查询（分页）
    public PageOutput<SalesDetailRow> GetSalesDetail(DateTime? start, DateTime? end, int pn, int ps) { ... }
    public PageOutput<ProductionDetailRow> GetProductionDetail(DateTime? start, DateTime? end, int pn, int ps) { ... }
    public PageOutput<ConsumptionDetailRow> GetConsumptionDetail(DateTime? start, DateTime? end, int pn, int ps) { ... }

    // 单色成本构成
    public CostDetailOutput GetCostBreakdown(long colorId) { ... }
}
```

聚合查询使用 LINQ GroupBy + EF Core ToList 后内存计算。

- [ ] **Step 3: 创建 DashboardAppService + 验证编译 + Commit**

```
GET /api/dashboard/sales-summary?start=&end=
GET /api/dashboard/production-summary?start=&end=
GET /api/dashboard/consumption-summary?start=&end=&materialType=
GET /api/dashboard/sales-detail?start=&end=&pageNumber=&pageSize=
GET /api/dashboard/production-detail?start=&end=&pageNumber=&pageSize=
GET /api/dashboard/consumption-detail?start=&end=&pageNumber=&pageSize=
GET /api/dashboard/cost-breakdown?colorId=
```

```bash
git add -A && git commit -m "feat: add dashboard aggregation service"
```

---

## Task 5: 后端迁移 + 验证

- [ ] **Step 1: 创建迁移并应用**

```bash
cd Pocket.Server
dotnet ef migrations Add QualityCost --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
dotnet ef database update --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
```

- [ ] **Step 2: Swagger 验证所有 API + Commit**

```bash
git add -A && git commit -m "feat: add quality cost migration"
```

---

## Task 6: 前端 — 质检入库 + 消耗统计页面

- [ ] **Step 1: 创建 Warehouse API + 页面**

`pages/quality/warehouse/index.vue`：
- 操作区：选合同（弹窗）→ 选颜色 → 填写质检数据 → 保存
- 下方：入库记录列表（按日期筛选）

弹窗选择已审核合同 → 加载该合同的颜色列表 → 选中颜色后显示已有累计数据 → 填写本次入库数据。

`pages/quality/warehouse/EntryForm.vue`：质检录入表单组件。

- [ ] **Step 2: 创建 Consumption API + 页面**

`pages/quality/consumption/index.vue`：
- 操作区：选合同 → 选颜色 → 搜索物料 → 添加消耗 → 批量保存
- 下方：该颜色已有消耗记录列表 + 成本汇总

`pages/quality/consumption/ConsumptionForm.vue`：消耗录入组件。

- [ ] **Step 3: 验证 + Commit**

```bash
git add -A && git commit -m "feat: add warehouse and consumption pages"
```

---

## Task 7: 前端 — 数据报表看板（ECharts）

- [ ] **Step 1: 安装确认 ECharts**

ECharts 5 已在 package.json 中（`echarts": "5.4.3"`）。确认可用。

- [ ] **Step 2: 创建 Dashboard API**

```typescript
// dashboardModel.ts
export interface SalesSummary {
  totalContracts: number;
  totalOrderAmount: number;
  monthlyTrend: { month: string; count: number; amount: number }[];
  customerDist: { customer: string; amount: number }[];
}

export interface ConsumptionSummary {
  topMaterials: { materialName: string; totalQty: number }[];
  dailyTrend: { date: string; qty: number }[];
}

// dashboard.ts — 7 个 API 函数对应后端 7 个端点
```

- [ ] **Step 3: 创建报表中心页面**

`pages/quality/dashboard/index.vue`：

页面结构：
- 顶部：日期范围选择器（`t-date-range-picker`）+ 可选筛选条件
- Tab 切换：销售数据 / 生产数据 / 染料消耗

**销售数据 Tab：**
- 图表区（左到右排列）：
  - 订单量趋势折线图（ECharts line）
  - 客户分布饼图（ECharts pie）
  - 接单金额柱状图（ECharts bar）
- 明细表格（`t-table` 分页）

**生产数据 Tab：**
- 图表区：
  - 投坯量趋势折线图
  - 排产完成率饼图（已排产 vs 未排产）
  - 一等品率柱状图
- 明细表格

**染料消耗 Tab：**
- 图表区：
  - 染料用量 TOP10 水平柱状图
  - 每日消耗趋势折线图
- 汇总表：物料名 + 总消耗量 + 总成本
- 明细表格（分页）
- 成本维度：点击某行可展开/弹窗查看该颜色的成本构成饼图

- [ ] **Step 4: 创建 ECharts 组件封装**

推荐创建一个通用图表包装组件 `src/components/Chart.vue`：
```vue
<template>
  <div ref="chartRef" :style="{ width, height }"></div>
</template>
<script setup lang="ts">
import { ref, onMounted, watch, onUnmounted } from 'vue';
import * as echarts from 'echarts';

const props = defineProps<{ option: Record<string, any>; width?: string; height?: string }>();
const chartRef = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;

onMounted(() => {
  chart = echarts.init(chartRef.value!);
  chart.setOption(props.option);
});

watch(() => props.option, (val) => chart?.setOption(val), { deep: true });
onUnmounted(() => chart?.dispose());

// 监听窗口 resize
</script>
```

- [ ] **Step 5: 创建路由模块**

`src/router/modules/quality.ts`：
```typescript
import Layout from '@/layouts/index.vue';

export default [
  {
    path: '/quality',
    component: Layout,
    redirect: '/quality/warehouse',
    name: 'quality',
    meta: { title: { zh_CN: '质量成本', en_US: 'Quality & Cost' }, icon: 'chart-bar' },
    children: [
      { path: 'warehouse', name: 'QualityWarehouse', component: () => import('@/pages/quality/warehouse/index.vue'), meta: { title: { zh_CN: '质检入库' } } },
      { path: 'consumption', name: 'QualityConsumption', component: () => import('@/pages/quality/consumption/index.vue'), meta: { title: { zh_CN: '消耗统计' } } },
      { path: 'dashboard', name: 'QualityDashboard', component: () => import('@/pages/quality/dashboard/index.vue'), meta: { title: { zh_CN: '数据报表' } } },
    ],
  },
];
```

- [ ] **Step 6: 验证 + Commit**

```bash
git add -A && git commit -m "feat: add dashboard pages with ECharts"
```

---

## Task 8: 集成测试 — P5 完整验证 + 端到端流程

- [ ] **Step 1: 质检入库验证**

- [ ] 选择已审核合同颜色 → 填写质检数据 → 保存
- [ ] 确认 ContractColor 累计数据自动更新
- [ ] 入库量达到要货数量时，完结状态变为"已完结"

- [ ] **Step 2: 消耗统计验证**

- [ ] 选择合同颜色 → 添加物料消耗 → 保存
- [ ] 确认 ContractColor.Cost 自动重算
- [ ] 查看成本明细（各物料占比）

- [ ] **Step 3: 报表看板验证**

- [ ] 销售数据：图表展示 + 明细表格
- [ ] 生产数据：图表展示 + 明细表格
- [ ] 染料消耗：TOP10 + 趋势 + 明细
- [ ] 日期筛选正常工作

- [ ] **Step 4: 端到端流程验证**

完整走一遍：创建报价 → 审批通过 → 导入合同 → 合同审核 → 创建处方 → 排产 → 质检入库 → 消耗记录 → 查看报表

- [ ] **Step 5: Final Commit**

```bash
git add -A && git commit -m "feat: complete P5 quality cost - warehouse, consumption, dashboard"
```
