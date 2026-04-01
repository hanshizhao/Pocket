# P4 生产流程 — 处方管理 + 生产计划 + 称料管理 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现围绕合同的生产行为：染色配方（处方）管理、排产计划、染料称量 + 助剂称量。

**Architecture:** 处方是核心，关联合同颜色和物料。三种处方类型（轧染/卷染/溢流）有不同的计算逻辑。生产计划和称料从处方派生。

**Tech Stack:** 同 P1

---

## File Structure

### Backend

```
Pocket.Server.EntityFramework.Core/
  Entities/
    Formula.cs, FormulaDye.cs, FormulaAuxiliary.cs, FormulaCorrection.cs
    ProcessExecutionSheet.cs
    ProductionPlan.cs
    WeighingRecord.cs, WeighingDetail.cs, WeighingTask.cs
  Configs/
    (每个实体一个配置文件)

Pocket.Server.Application/
  Formula/
    Dtos/ (FormulaInput, FormulaOutput, FormulaDyeInput, FormulaAuxiliaryInput, FormulaCorrectionOutput, ProcessExecutionSheetInput)
    Services/IFormulaService.cs, FormulaService.cs
    FormulaAppService.cs
  ProductionPlan/
    Dtos/ (ProductionPlanInput, ProductionPlanOutput, UnscheduledColorOutput)
    Services/IProductionPlanService.cs, ProductionPlanService.cs
    ProductionPlanAppService.cs
  Weighing/
    Dtos/ (WeighingRecordOutput, WeighingTaskInput, WeighingTaskOutput)
    Services/IWeighingService.cs, WeighingService.cs
    WeighingAppService.cs
```

### Frontend

```
src/
  api/model/formulaModel.ts, productionPlanModel.ts, weighingModel.ts
  api/formula.ts, productionPlan.ts, weighing.ts
  pages/production/formula/ (列表、创建、详情)
  pages/production/plan/ (生产计划页)
  pages/production/weighing/ (称料记录)
  pages/production/weighing-task/ (助剂称量)
  router/modules/production.ts
```

---

## Task 1: 后端实体 — Formula 相关（6 个实体）

**Files:**
- Create: Formula, FormulaDye, FormulaAuxiliary, FormulaCorrection, ProcessExecutionSheet
- Create: 对应 Config 文件
- Modify: `DefaultDbContext.cs`

- [ ] **Step 1: 创建 Formula 实体**

```csharp
public class Formula : BaseEntity
{
    public string OrderNo { get; set; } = string.Empty;
    public long ColorId { get; set; }
    public string? Customer { get; set; }
    public string? Spec { get; set; }
    public string? Shade { get; set; }
    public string? LightSource { get; set; }
    public string? BatchCount { get; set; }
    public string? GreyFabric { get; set; }
    public string? Equipment { get; set; }
    public string? Speed { get; set; }
    public string Type { get; set; } = string.Empty;  // 轧染/卷染/溢流
    public decimal? Volume { get; set; }               // 轧染专用 ml
    public string? SemiContinuous { get; set; }
    public string? LevelingAgentTime { get; set; }
    public string? MotherAlkali { get; set; }
    public string? InsurancePowder { get; set; }
    public string? FluePowder { get; set; }
    public string? Catalyst { get; set; }
    public string? FixingAgentTime { get; set; }
    public string? AntiWrinkle { get; set; }
    public string? WhiteningAgent { get; set; }
    public string? SampleRemark { get; set; }
    public string? Rework { get; set; }
    public string? SampleApproval { get; set; }
    public int Status { get; set; } = 0;  // 0未完成 1已完成 2已使用
    // 制表人使用 BaseEntity 继承的 CreatedBy (long?) 和 CreatedByName (string?)
    public DateTime PostDate { get; set; } = DateTime.UtcNow;

    public ContractColor? Color { get; set; }
    public List<FormulaDye> Dyes { get; set; } = [];
    public List<FormulaAuxiliary> Auxiliaries { get; set; } = [];
    public ProcessExecutionSheet? ExecutionSheet { get; set; }
}
```

- [ ] **Step 2: 创建 FormulaDye / FormulaAuxiliary / FormulaCorrection**

```csharp
// FormulaDye.cs
public class FormulaDye : BaseEntity
{
    public long FormulaId { get; set; }
    public long MaterialId { get; set; }
    public decimal Usage { get; set; }
    public decimal Concentration { get; set; }
    public decimal? OriginalConc { get; set; }

    public Formula? Formula { get; set; }
    public Material? Material { get; set; }
}

// FormulaAuxiliary.cs
public class FormulaAuxiliary : BaseEntity
{
    public long FormulaId { get; set; }
    public long MaterialId { get; set; }
    public decimal Usage { get; set; }

    public Formula? Formula { get; set; }
    public Material? Material { get; set; }
}

// FormulaCorrection.cs
public class FormulaCorrection
{
    public long Id { get; set; }
    public long FormulaDyeId { get; set; }
    public long MaterialId { get; set; }
    public decimal Coefficient { get; set; }
    public decimal CorrectedConc { get; set; }
    public string? Status { get; set; }
    public DateTime CreatedTime { get; set; } = DateTime.UtcNow;

    public FormulaDye? FormulaDye { get; set; }
    public Material? Material { get; set; }
}
```

- [ ] **Step 3: 创建 ProcessExecutionSheet**

```csharp
public class ProcessExecutionSheet
{
    public long Id { get; set; }
    public long FormulaId { get; set; }
    public string? VacuumTemp { get; set; }
    public string? PHValue { get; set; }
    public string? MaterialQty { get; set; }
    public string? CombinedQty { get; set; }
    public string? LiquidQty { get; set; }
    public string? PostTreat1 { get; set; }
    public string? PostTreat2 { get; set; }
    public string? PostTreat3 { get; set; }
    public string? EmptyMethod { get; set; }
    public string? Level { get; set; }
    public string? WaterPressure { get; set; }
    public string? OperatorName { get; set; }
    public DateTime? OperationDate { get; set; }

    public Formula? Formula { get; set; }
}
```

- [ ] **Step 4: 创建配置文件 + 更新 DbContext + 验证编译 + Commit**

配置要点：
- FormulaDye/Auxiliary：FormulaId 索引，级联删除
- ProcessExecutionSheet：FormulaId 唯一索引（一对一）
- FormulaCorrection：FormulaDyeId 索引

```bash
git add -A && git commit -m "feat: add formula related entities"
```

---

## Task 2: 后端实体 — ProductionPlan + Weighing（3 个实体）

- [ ] **Step 1: 创建 ProductionPlan 实体**

```csharp
public class ProductionPlan : BaseEntity
{
    public DateTime PlanDate { get; set; }
    public long ContractId { get; set; }
    public long ColorId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string OrderNo { get; set; } = string.Empty;
    public string? Spec { get; set; }
    public string ColorName { get; set; } = string.Empty;
    public decimal? DemandQty { get; set; }
    public decimal InputQty { get; set; }
    public string? Remark { get; set; }
}
```

- [ ] **Step 2: 创建 WeighingRecord / WeighingDetail / WeighingTask**

```csharp
// WeighingRecord.cs
public class WeighingRecord : BaseEntity
{
    public string DocumentNo { get; set; } = string.Empty;
    public long FormulaId { get; set; }
    public long ColorId { get; set; }
    public decimal? DisplayQty { get; set; }
    public decimal ActualQty { get; set; }
    public long OperatorId { get; set; }
    public string OperatorName { get; set; } = string.Empty;
    public int Status { get; set; } = 0;  // 0已发送 1已接收 2已完成 -1终止 -9撤回
    public DateTime SubmitTime { get; set; } = DateTime.UtcNow;
    public DateTime? CompleteTime { get; set; }

    public Formula? Formula { get; set; }
    public List<WeighingDetail> Details { get; set; } = [];
}

// WeighingDetail.cs
public class WeighingDetail : BaseEntity
{
    public string DocumentNo { get; set; } = string.Empty;
    public long MaterialId { get; set; }
    public decimal Concentration { get; set; }
    public decimal PlannedQty { get; set; }
    public decimal? ActualQty { get; set; }

    public Material? Material { get; set; }
}

// WeighingTask.cs
public class WeighingTask : BaseEntity
{
    public string WorkId { get; set; } = string.Empty;
    public string OrderNo { get; set; } = string.Empty;
    public long ColorId { get; set; }
    public string ColorName { get; set; } = string.Empty;
    public string? EquipmentName { get; set; }
    public decimal? PlanQty { get; set; }
    public string BinQuantities { get; set; } = "[]";  // JSON
    public int Status { get; set; }
    public long OperatorId { get; set; }
    public string OperatorName { get; set; } = string.Empty;
    public int PrintCount { get; set; }
    public DateTime SubmitTime { get; set; } = DateTime.UtcNow;
}
```

- [ ] **Step 3: 配置 + 更新 DbContext + 验证编译 + Commit**

```bash
git add -A && git commit -m "feat: add production plan and weighing entities"
```

---

## Task 3: 后端服务 — FormulaService

**Files:**
- Create: Formula DTOs + IFormulaService + FormulaService + FormulaAppService

- [ ] **Step 1: 创建 Formula DTOs**

```csharp
// 创建处方输入
public class FormulaInput
{
    public long ColorId { get; set; }
    public string Type { get; set; } = "轧染";
    public decimal? Volume { get; set; }
    // ... 工艺参数字段
    public List<FormulaDyeInput> Dyes { get; set; } = [];
    public List<FormulaAuxiliaryInput> Auxiliaries { get; set; } = [];
}

public class FormulaDyeInput
{
    public long MaterialId { get; set; }
    public decimal Concentration { get; set; }
    // Usage 自动计算
}

public class FormulaAuxiliaryInput
{
    public long MaterialId { get; set; }
    public decimal Usage { get; set; }
}
```

- [ ] **Step 2: 创建 FormulaService 核心业务逻辑**

关键逻辑：

```csharp
public class FormulaService : IFormulaService, ITransient
{
    // 创建处方
    public long Create(FormulaInput input)
    {
        // 1. 校验合同已审核
        var color = _colorRepo.Find(input.ColorId)
            ?? throw Oops.Oh("合同颜色不存在");
        var contract = _contractRepo.Find(color.ContractId);
        if (contract == null || contract.Status != 3)
            throw Oops.Oh("合同未审核，无法创建处方");

        // 2. 创建 Formula
        var formula = new Formula
        {
            OrderNo = contract.OrderNo,
            ColorId = input.ColorId,
            Customer = contract.CustomerName,
            Spec = contract.Spec,
            Shade = color.Name,
            LightSource = contract.LightSource,
            Type = input.Type,
            Volume = input.Volume,
            // ... 其他工艺参数从 input 映射
            CreatedBy = UserManager.UserId.ToLong(),
            CreatedByName = UserManager.UserName,
            PostDate = DateTime.UtcNow,
        };

        // 3. 处理染料明细 — 根据处方类型计算用量
        foreach (var dyeInput in input.Dyes)
        {
            decimal usage;
            if (input.Type == "轧染" && input.Volume.HasValue && input.Volume.Value > 0)
            {
                // 轧染：用量 = 浓度 × (毫升数 / 1000)
                usage = dyeInput.Concentration * (input.Volume.Value / 1000m);
            }
            else
            {
                // 卷染/溢流：直接使用浓度值作为用量
                usage = dyeInput.Concentration;
            }

            formula.Dyes.Add(new FormulaDye
            {
                MaterialId = dyeInput.MaterialId,
                Concentration = dyeInput.Concentration,
                Usage = usage,
                OriginalConc = dyeInput.Concentration,  // 记录初始浓度
            });
        }

        // 4. 处理化助料明细
        foreach (var auxInput in input.Auxiliaries)
        {
            formula.Auxiliaries.Add(new FormulaAuxiliary
            {
                MaterialId = auxInput.MaterialId,
                Usage = auxInput.Usage,
            });
        }

        // 5. 自动判断状态
        formula.Status = formula.Dyes.Any(d => d.Usage > 0) ? 1 : 0;

        _formulaRepo.Insert(formula);
        return formula.Id;
    }

    // 从已有处方导入模板
    public long Import(long sourceId, long targetColorId)
    {
        // 复制源处方的 Dye/Auxiliary 明细到新颜色
    }

    // 修改处方（调整染料/化助料）
    public void Update(long id, FormulaInput input) { ... }

    // 投入生产 — 标记已使用
    public void MarkAsUsed(long id) { Status = 2; }

    // 分页查询
    public PageOutput<FormulaOutput> GetList(int pn, int ps, int? status, string? keyword) { ... }

    // 详情
    public FormulaOutput GetById(long id) { ... } // 含 Dye/Auxiliary/ExecutionSheet
}
```

- [ ] **Step 3: 创建 FormulaAppService**

```
POST   /api/formula/post
POST   /api/formula/import/{sourceId}?targetColorId=
GET    /api/formula/get-list
GET    /api/formula/get-by-id?id=
PUT    /api/formula/put
PUT    /api/formula/use?id=
PUT    /api/formula/execution-sheet   → 创建/修改工艺执行单
DELETE /api/formula/delete?id=
```

- [ ] **Step 4: 验证编译 + Commit**

```bash
git add -A && git commit -m "feat: add formula service with calculation logic"
```

---

## Task 4: 后端服务 — ProductionPlanService + WeighingService

- [ ] **Step 1: 创建 ProductionPlanService**

```csharp
public interface IProductionPlanService
{
    // 查询未排产颜色（从已审核合同的 ContractColor 中筛选 SchedulingStatus=="未排产"）
    List<UnscheduledColorOutput> GetUnscheduledColors();

    // 创建计划（批量）
    void Create(List<ProductionPlanInput> items);
    // 每个item: colorId, inputQty, remark
    // 同时更新 ContractColor.SchedulingStatus = "已排产"

    // 按日期查询计划
    PageOutput<ProductionPlanOutput> GetList(DateTime? date, int pn, int ps);

    // 取消计划
    void Delete(long id);  // 恢复 ContractColor.SchedulingStatus = "未排产"
}
```

- [ ] **Step 2: 创建 WeighingService**

```csharp
public interface IWeighingService
{
    // 从处方生成称料单
    long GenerateFromFormula(long formulaId);
    // 提取处方的 Dye 明细 → 创建 WeighingRecord + WeighingDetail
    // 自动生成 DocumentNo: "CL" + yyyyMMdd + 三位序号

    // 更新称料状态
    void UpdateStatus(long id, int status);

    // 称料记录分页
    PageOutput<WeighingRecordOutput> GetList(int? status, int pn, int ps);

    // 称料详情
    WeighingRecordOutput GetById(long id);

    // 创建助剂称量任务
    long CreateWeighingTask(WeighingTaskInput input);
    // 校验：至少一个槽位 > 0，总重量 <= MaxWeighingCapacity
    // 自动生成 WorkId: "ZZ" + yyyyMMdd + 三位序号

    // 最近工单
    List<WeighingTaskOutput> GetRecentTasks(int count = 15);

    // 打印数据
    WeighingTaskOutput GetPrintData(long id);
}
```

- [ ] **Step 3: 创建 AppService + 验证编译 + Commit**

```bash
git add -A && git commit -m "feat: add production plan and weighing services"
```

---

## Task 5: 后端迁移 + 验证

- [ ] **Step 1: 创建迁移**

```bash
cd Pocket.Server
dotnet ef migrations Add Production --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
dotnet ef database update --project Pocket.Server.Database.Migrations --startup-project Pocket.Server.Web.Entry
```

- [ ] **Step 2: Swagger 验证所有 API**

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add production flow migration"
```

---

## Task 6: 前端 — 处方管理页面

**Files:**
- Create: API 类型 + API 文件
- Create: 处方列表页、创建页、详情页

- [ ] **Step 1: 创建 Formula API**

```typescript
// formulaModel.ts
export interface FormulaInfo {
  id: number;
  orderNo: string;
  colorId: number;
  colorName?: string;
  customer?: string;
  spec?: string;
  type: string;
  status: number;
  volume?: number;
  dyes: FormulaDyeInfo[];
  auxiliaries: FormulaAuxiliaryInfo[];
  executionSheet?: ProcessExecutionSheetInfo;
  createdBy: string;
  postDate: string;
}

export interface FormulaDyeInfo {
  id: number;
  materialId: number;
  materialName: string;
  usage: number;
  concentration: number;
}

export interface FormulaForm {
  colorId: number;
  type: string;
  volume?: number;
  // 工艺参数...
  dyes: { materialId: number; concentration: number }[];
  auxiliaries: { materialId: number; usage: number }[];
}
```

- [ ] **Step 2: 创建处方列表页**

`pages/production/formula/index.vue`：
- 状态 Tab：未完成 / 已完成 / 已使用 / 全部
- 搜索：订单号、客户
- 双击跳转详情

- [ ] **Step 3: 创建处方创建页**

`pages/production/formula/Create.vue`：
1. 选择合同颜色（弹窗，显示已审核合同的 ContractColor 列表）
2. 选中后自动填充：订单号、客户、规格、色位
3. 选择处方类型（轧染/卷染/溢流）
4. 轧染时显示毫升数输入框
5. 染料明细区：从物料库搜索添加，填写浓度，自动计算用量
   - 轧染：`用量 = 浓度 × (毫升数 / 1000)`
6. 化助料明细区：从物料库搜索添加，填写用量
7. 工艺参数区（母碱、保险粉、催化剂等文本输入）
8. 支持从已有处方导入模板（弹窗搜索已有处方，选择后复制明细）

- [ ] **Step 4: 创建处方详情页**

`pages/production/formula/Detail.vue`：
- 只读展示处方信息 + 染料/化助料明细
- 根据状态显示操作按钮：
  - 已完成：可修改、可投入生产、可创建工艺执行单
  - 已使用：可查看工艺执行单、修正系数
- 工艺执行单表单（蒸汽温度、PH值、用量等文本输入）

- [ ] **Step 5: 验证 + Commit**

```bash
git add -A && git commit -m "feat: add formula management pages"
```

---

## Task 7: 前端 — 生产计划 + 称料页面

- [ ] **Step 1: 创建生产计划页面**

`pages/production/plan/index.vue`：
- 左侧面板：未排产颜色列表（查询 `/api/production-plan/unscheduled-colors`）
  - 列：客户、订单号、色名、要货数量
  - 双击添加到右侧计划列表
- 右侧面板：已选计划列表
  - 每行可填写投坯数量（必填数字）
  - 可移除已选行
- 顶部：选择计划日期
- 保存按钮：批量创建计划

- [ ] **Step 2: 创建称料记录页面**

`pages/production/weighing/index.vue`：
- 状态 Tab：已发送 / 已接收 / 已完成 / 全部
- 列表显示称料单号、订单号、色名、状态、操作人、时间
- 双击查看详情

`pages/production/weighing/Detail.vue`：
- 处方基本信息
- 称料明细表（物料名称、处方浓度、计划用量、实际称量）
- 状态操作按钮：接收、完成

- [ ] **Step 3: 创建助剂称量页面**

`pages/production/weighing-task/index.vue`：
- 上方操作区：
  - 选择合同颜色（弹窗）
  - 显示颜色信息
  - 设备名称输入、计划数量输入
  - 6个槽位用量输入（槽名从 WeighingBinConfig 读取）
  - 实时显示总重量，校验不超过 MaxWeighingCapacity
  - 保存/打印按钮
- 下方：最近15条工单列表

- [ ] **Step 4: 创建路由模块**

`src/router/modules/production.ts`：
```typescript
import Layout from '@/layouts/index.vue';

export default [
  {
    path: '/production',
    component: Layout,
    redirect: '/production/formula',
    name: 'production',
    meta: { title: { zh_CN: '生产管理', en_US: 'Production' }, icon: 'precise-monitor' },
    children: [
      { path: 'formula', name: 'ProductionFormula', component: () => import('@/pages/production/formula/index.vue'), meta: { title: { zh_CN: '处方管理' } } },
      { path: 'formula/create', name: 'ProductionFormulaCreate', component: () => import('@/pages/production/formula/Create.vue'), meta: { title: { zh_CN: '创建处方' }, hidden: true } },
      { path: 'formula/detail/:id', name: 'ProductionFormulaDetail', component: () => import('@/pages/production/formula/Detail.vue'), meta: { title: { zh_CN: '处方详情' }, hidden: true } },
      { path: 'plan', name: 'ProductionPlan', component: () => import('@/pages/production/plan/index.vue'), meta: { title: { zh_CN: '生产计划' } } },
      { path: 'weighing', name: 'ProductionWeighing', component: () => import('@/pages/production/weighing/index.vue'), meta: { title: { zh_CN: '称料管理' } } },
      { path: 'weighing/detail/:id', name: 'ProductionWeighingDetail', component: () => import('@/pages/production/weighing/Detail.vue'), meta: { title: { zh_CN: '称料详情' }, hidden: true } },
      { path: 'weighing-task', name: 'ProductionWeighingTask', component: () => import('@/pages/production/weighing-task/index.vue'), meta: { title: { zh_CN: '助剂称量' } } },
    ],
  },
];
```

- [ ] **Step 5: 验证 + Commit**

```bash
git add -A && git commit -m "feat: add production plan and weighing pages"
```

---

## Task 8: 集成测试 — P4 完整验证

- [ ] 处方：创建 → 修改 → 投入生产 → 创建工艺执行单
- [ ] 处方导入模板功能
- [ ] 轧染用量自动计算
- [ ] 生产计划：选颜色 → 排产 → 查看计划 → 取消计划
- [ ] 称料：从处方生成称料单 → 接收 → 完成
- [ ] 助剂称量：选颜色 → 填6槽 → 保存 → 打印

```bash
git add -A && git commit -m "feat: complete P4 production flow"
```
