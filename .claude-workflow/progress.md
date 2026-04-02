# P5 质量成本 — 质检入库 + 消耗统计 + 数据报表 进度

**模块**: phase5-quality-cost
**来源**: docs/superpowers/plans/phase5-quality-cost.md
**创建时间**: 2026-04-02

---

## 功能进度

| ID | 描述 | 类别 | 状态 | 测试类型 |
|----|------|------|------|----------|
| FEAT-033 | WarehouseEntry + MaterialConsumption 实体（2 个实体 + 2 个配置） | 后端 | pending | static |
| FEAT-034 | WarehouseService（质检入库 + 累计数据自动回写） | 后端 | pending | api_runtime |
| FEAT-035 | ConsumptionService（物料消耗 + 成本自动核算） | 后端 | pending | api_runtime |
| FEAT-036 | DashboardService（销售/生产/消耗报表聚合查询） | 后端 | pending | api_runtime |
| FEAT-037 | 数据库迁移 + Swagger API 验证 | 后端 | pending | api_runtime |
| FEAT-038 | 质检入库页 + 消耗统计页 | 前端 | pending | e2e |
| FEAT-039 | 数据报表看板（3 Tab + ECharts） + 路由 | 前端 | pending | e2e |
| FEAT-040 | P5 完整质量成本集成测试 | 集成 | pending | e2e |

## 依赖关系

```
FEAT-033 → FEAT-034 ──→ FEAT-037
    ↓         ↓            ↓
FEAT-033 → FEAT-035 ──→ FEAT-037
                       FEAT-036 ──→ FEAT-037
                                        ↓
                              FEAT-038 → FEAT-039 → FEAT-040
```

## 统计

- **总功能数**: 8
- **已完成**: 0
- **进行中**: 0
- **待开始**: 8
- **后端任务**: 5 (FEAT-033~037)
- **前端任务**: 2 (FEAT-038~039)
- **集成测试**: 1 (FEAT-040)

## 更新日志

- **2026-04-02**: 初始化 P5 工作流，定义 FEAT-033~040 功能清单
