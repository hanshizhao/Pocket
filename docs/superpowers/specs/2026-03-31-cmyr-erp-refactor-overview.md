# CMYR ERP 重构设计 — 总览

## 项目背景

将深州市天元纺织有限公司的印染 ERP 系统从 WinForms 桌面应用重构为现代 Web 应用。

- 旧系统：.NET Framework 4.8 + WinForms + MySQL
- 新系统：.NET 10 + Furion + Vue 3 + TDesign

## 技术栈

| 层 | 选型 |
|---|---|
| 后端框架 | .NET 10 + Furion v4 |
| ORM | EF Core 10 + MySql.EntityFrameworkCore 10.0 |
| 前端框架 | Vue 3 + TypeScript + TDesign Vue Next |
| 状态管理 | Pinia + 持久化插件 |
| HTTP | Axios（前端）+ Furion IDynamicApiController（后端） |
| 认证 | JWT Bearer Token |
| 图表 | ECharts 5 |
| 部署 | Docker + GitHub Actions CI/CD |

## 后端分层（Pocket.Server 6项目结构）

```
Pocket.Server.Web.Entry        → 入口（ASP.NET Core Host）
Pocket.Server.Web.Core         → 中间件（JWT、CORS、路由）
Pocket.Server.Application      → 业务逻辑（Dynamic API 服务）
Pocket.Server.Core             → 共享核心（Furion、工具类）
Pocket.Server.EntityFramework.Core  → DbContext、实体、仓储
Pocket.Server.Database.Migrations   → 数据库迁移
```

## 前端结构

```
Pocket.Vue/src/
  api/          → 按模块组织的 API 调用
  pages/        → 按模块组织的页面
  router/       → 路由配置（动态菜单）
  store/        → Pinia 状态（用户、权限、模块状态）
  components/   → 共享组件
  layouts/      → 布局（侧边栏、顶栏）
```

## 关键约定

- **后端 API 命名**：使用 Furion IDynamicApiController 自动生成路由，遵循 Furion 命名规范：
  - 类名去掉"AppService"后缀即为控制器名（如 `UserAppService` → `/api/user`）
  - 方法名即路由（如 `GetList` → `GET /api/user/get-list`，`Post` → `POST /api/user/post`）
  - HTTP 动词由方法名前缀推断：Get→GET, Post→POST, Put→PUT, Delete→DELETE
  - 使用 `[ApiDescriptionSettings(Name = "xxx")]` 自定义子路由名
  - 前端调用时使用 Furion 生成的实际路径
- **前端 API 层**：按模块分文件（`api/contract.ts`、`api/material.ts`）
- **数据库迁移**：每个阶段完成后打一次 Migration
- **接口响应统一格式**：`{ code: number, data: T, message: string }`
- **分页统一**：使用自定义 `PageOutput<T>` 类（定义在 `Pocket.Server.Core/Models/PageOutput.cs`），字段：`{ pageNumber, pageSize, totalItemCount, totalPageCount, items }`。该类型与 Furion 的 UnifyResult 中间件兼容，作为 `{ code, data, message }` 中的 `data` 字段返回

## 错误响应规范

业务异常通过 `Oops.Oh("message")` 抛出，Furion 自动包装为统一响应：

```json
{ "statusCode": 400, "succeeded": false, "data": null, "errors": { "message": "错误描述" } }
```

| 场景 | HTTP 状态码 | 示例消息 |
|------|------------|---------|
| 参数验证失败 | 400 | 字段校验失败 |
| 业务规则违反 | 400 | 用户名已存在 / 状态不允许此操作 |
| 未认证 | 401 | 未登录或 Token 过期 |
| 无权限 | 403 | 无操作权限 |
| 资源不存在 | 404 | 用户不存在 |

## 分阶段方案（按依赖层自底向上）

| 阶段 | 文档 | 内容 |
|------|------|------|
| P1 | [phase1-infrastructure.md](./phase1-infrastructure.md) | 用户管理 + 认证授权 + 系统框架 |
| P2 | [phase2-master-data.md](./phase2-master-data.md) | 物料管理 + 机台管理 + 工艺管理 |
| P3 | [phase3-sales-flow.md](./phase3-sales-flow.md) | 报价管理 + 合同管理 |
| P4 | [phase4-production.md](./phase4-production.md) | 处方管理 + 生产计划 + 称料管理 |
| P5 | [phase5-quality-cost.md](./phase5-quality-cost.md) | 质检入库 + 消耗统计 + 数据报表 |

## 实体总览

```
[用户权限]
  User（用户）── Role（角色）── Permission（权限/菜单）

[主数据]
  Material（物料）
  Equipment（机台）
  ProcessNode（工艺节点）── ProcessGroup（工艺路线）
  ProcessNodeEquipment（节点-设备 多对多，关联表）
  ProcessMapping（路线-节点 多对多，关联表，含 SortOrder 排序字段）
  SystemParameter（系统参数）
  WeighingBinConfig（称量槽配置）

[销售流程]
  Offer（报价单）── OfferItem（报价明细）
  OfferComment（报价审批意见）

[合同]
  Contract（合同）── ContractColor（合同颜色）

[生产]
  Formula（处方）── FormulaDye（打底液染料明细）── FormulaAuxiliary（化助料明细）
  FormulaCorrection（处方系数修正）
  ProcessExecutionSheet（工艺执行单）
  WeighingRecord（称料记录）── WeighingDetail（称料明细）
  WeighingTask（助剂称量任务）
  ProductionPlan（生产计划项）

[质量成本]
  WarehouseEntry（质检入库明细）
  MaterialConsumption（物料消耗记录）
```

## 核心实体关系

```
Offer ──1:N──> OfferItem
                    │ (完成后导入)
                    v
Contract ──1:N──> ContractColor ──1:N──> Formula
       │              │                     │
       │              ├── FormulaDye ──N:1──> Material
       │              ├── FormulaAuxiliary ──N:1──> Material
       │              ├── ProcessExecutionSheet
       │              ├── WeighingRecord ──1:N──> WeighingDetail
       │              ├── WeighingTask
       │              ├── WarehouseEntry
       │              └── MaterialConsumption ──N:1──> Material
       │
       └── ProductionPlan
```

## 业务闭环数据流

```
报价单创建 → 多级审批 → 合同导入 → 合同审核
    ↓
处方创建 → 称料 → 生产 → 质检入库（回写合同颜色累计数据）
    ↓                         ↓
  消耗记录 ←──────────────────┘
    ↓
成本自动核算（回写 ContractColor.Cost）
    ↓
报表看板（实时汇总展示）
```
