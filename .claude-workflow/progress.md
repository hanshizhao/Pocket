# P4 生产流程 — 处方管理 + 生产计划 + 称料管理 进度

**模块**: phase4-production
**来源**: docs/superpowers/plans/phase4-production.md
**创建时间**: 2026-04-02

---

## 功能进度

| ID | 描述 | 类别 | 状态 | 测试类型 |
|----|------|------|------|----------|
| FEAT-025 | Formula 相关实体（5 个实体 + 配置） | 后端 | passed | static |
| FEAT-026 | ProductionPlan/Weighing 实体（4 个实体 + 配置） | 后端 | passed | static |
| FEAT-027 | FormulaService（处方 CRUD + 用量计算） | 后端 | passed | api_runtime |
| FEAT-028 | ProductionPlanService + WeighingService | 后端 | passed | api_runtime |
| FEAT-029 | 数据库迁移 + Swagger API 验证 | 后端 | pending | api_runtime |
| FEAT-030 | 处方管理页面（列表+创建+详情） | 前端 | pending | e2e |
| FEAT-031 | 生产计划+称料管理+助剂称量页面 | 前端 | pending | e2e |
| FEAT-032 | P4 完整生产流程集成测试 | 集成 | pending | e2e |

## 依赖关系

```
FEAT-025 → FEAT-027 ──────────────────────→ FEAT-029
    ↓                                            ↓
FEAT-026 → FEAT-028 ────────────────→ FEAT-029
                                              ↓
                               FEAT-030 → FEAT-031 → FEAT-032
```

## 统计

- **总功能数**: 8
- **已完成**: 4
- **进行中**: 0
- **待开始**: 5
- **后端任务**: 5 (FEAT-025~029)
- **前端任务**: 2 (FEAT-030~031)
- **集成测试**: 1 (FEAT-032)

## 更新日志

- **2026-04-02**: FEAT-028 验证通过 — ProductionPlanService + WeighingService，17/17 API 测试通过（修复路由属性、EF Core StartsWith、跟踪冲突、迁移缺失列）
- **2026-04-02**: FEAT-027 验证通过 — FormulaService CRUD + 用量计算 + 导入模板 + 投入生产 + 工艺执行单，13/13 API 测试通过
- **2026-04-02**: FEAT-025 验证通过 — Formula/FormulaDye/FormulaAuxiliary/FormulaCorrection/ProcessExecutionSheet + 5 配置，11/11 静态测试通过
- **2026-04-02**: FEAT-026 验证通过 — ProductionPlan/WeighingRecord/WeighingDetail/WeighingTask + 4 配置，9/9 静态测试通过
- **2026-04-02**: 初始化 P4 工作流，定义 FEAT-025~032 功能清单
