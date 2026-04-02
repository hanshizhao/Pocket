/**
 * FEAT-026: 生产计划/称料相关实体定义 - 静态验证
 * 验证 ProductionPlan / WeighingRecord / WeighingDetail / WeighingTask 及 4 个配置
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-026: 生产计划/称料相关实体定义', () => {
  const projectRoot = path.join(__dirname, '../../');
  const entityPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Entities';
  const configPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Configs';

  // ── ProductionPlan 实体 ──
  test('1. ProductionPlan 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'ProductionPlan.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class ProductionPlan : BaseEntity');
    // FK
    expect(content).toContain('long ContractId');
    expect(content).toContain('long ColorId');
    // 基本信息
    expect(content).toContain('DateTimeOffset PlanDate');
    expect(content).toContain('string CustomerName');
    expect(content).toContain('string OrderNo');
    expect(content).toContain('string Spec');
    expect(content).toContain('string ColorName');
    // 数量
    expect(content).toContain('decimal? DemandQty');
    expect(content).toContain('decimal InputQty');
    expect(content).toContain('string Remark');
    // 导航属性
    expect(content).toContain('Contract Contract');
    expect(content).toContain('ContractColor Color');
  });

  test('2. ProductionPlan 配置 — PlanDate 索引 + ContractId+ColorId 组合索引', async () => {
    const file = path.join(projectRoot, configPath, 'ProductionPlanConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("ProductionPlan")');
    expect(content).toContain('HasIndex(p => p.PlanDate)');
    expect(content).toContain('HasIndex(p => new { p.ContractId, p.ColorId })');
    // 精度
    expect(content).toContain('HasPrecision(18, 4)');
    // 合同 — Restrict
    expect(content).toContain('HasOne(p => p.Contract)');
    expect(content).toContain('DeleteBehavior.Restrict');
    // 色位 — Restrict
    expect(content).toContain('HasOne(p => p.Color)');
  });

  // ── WeighingRecord 实体 ──
  test('3. WeighingRecord 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'WeighingRecord.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class WeighingRecord : BaseEntity');
    expect(content).toContain('string DocumentNo');
    expect(content).toContain('long FormulaId');
    expect(content).toContain('long ColorId');
    expect(content).toContain('decimal? DisplayQty');
    expect(content).toContain('decimal ActualQty');
    expect(content).toContain('long? OperatorId');
    expect(content).toContain('string OperatorName');
    expect(content).toContain('int Status');
    expect(content).toContain('DateTimeOffset? SubmitTime');
    expect(content).toContain('DateTimeOffset? CompleteTime');
    // 导航属性
    expect(content).toContain('Formula Formula');
    expect(content).toContain('List<WeighingDetail> Details');
  });

  test('4. WeighingRecord 配置 — DocumentNo 唯一索引 + FormulaId 索引', async () => {
    const file = path.join(projectRoot, configPath, 'WeighingRecordConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("WeighingRecord")');
    expect(content).toContain('HasIndex(r => r.DocumentNo).IsUnique()');
    expect(content).toContain('HasIndex(r => r.FormulaId)');
    // 精度
    expect(content).toContain('HasPrecision(18, 4)');
    // 处方 — Restrict
    expect(content).toContain('HasOne(r => r.Formula)');
    expect(content).toContain('DeleteBehavior.Restrict');
    // 明细 — Cascade
    expect(content).toContain('HasMany(r => r.Details)');
    expect(content).toContain('DeleteBehavior.Cascade');
  });

  // ── WeighingDetail 实体 ──
  test('5. WeighingDetail 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'WeighingDetail.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class WeighingDetail : BaseEntity');
    expect(content).toContain('string DocumentNo');
    expect(content).toContain('long MaterialId');
    expect(content).toContain('decimal Concentration');
    expect(content).toContain('decimal PlannedQty');
    expect(content).toContain('decimal? ActualQty');
    // 导航属性
    expect(content).toContain('WeighingRecord Record');
    expect(content).toContain('Material Material');
  });

  test('6. WeighingDetail 配置 — DocumentNo 索引 + 精度', async () => {
    const file = path.join(projectRoot, configPath, 'WeighingDetailConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("WeighingDetail")');
    expect(content).toContain('HasIndex(d => d.DocumentNo)');
    expect(content).toContain('HasPrecision(18, 4)');
    // 物料 — Restrict
    expect(content).toContain('HasOne(d => d.Material)');
    expect(content).toContain('DeleteBehavior.Restrict');
  });

  // ── WeighingTask 实体 ──
  test('7. WeighingTask 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'WeighingTask.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class WeighingTask : BaseEntity');
    expect(content).toContain('string WorkId');
    expect(content).toContain('string OrderNo');
    expect(content).toContain('long ColorId');
    expect(content).toContain('string ColorName');
    expect(content).toContain('string EquipmentName');
    expect(content).toContain('decimal? PlanQty');
    expect(content).toContain('string BinQuantities');
    expect(content).toContain('int Status');
    expect(content).toContain('long? OperatorId');
    expect(content).toContain('string OperatorName');
    expect(content).toContain('int PrintCount');
    expect(content).toContain('DateTimeOffset? SubmitTime');
    // 导航属性
    expect(content).toContain('ContractColor Color');
  });

  test('8. WeighingTask 配置 — WorkId 唯一索引 + ColorId 索引', async () => {
    const file = path.join(projectRoot, configPath, 'WeighingTaskConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("WeighingTask")');
    expect(content).toContain('HasIndex(t => t.WorkId).IsUnique()');
    expect(content).toContain('HasIndex(t => t.ColorId)');
    // 精度
    expect(content).toContain('HasPrecision(18, 4)');
    // 色位 — Restrict
    expect(content).toContain('HasOne(t => t.Color)');
    expect(content).toContain('DeleteBehavior.Restrict');
  });

  // ── 编译验证 ──
  test('9. EntityFramework.Core 项目编译成功', async () => {
    const csproj = path.join(projectRoot, 'Pocket.Server/Pocket.Server.EntityFramework.Core/Pocket.Server.EntityFramework.Core.csproj');
    const result = execSync('dotnet build --no-restore', {
      cwd: path.dirname(csproj),
      stdio: 'pipe',
      encoding: 'utf-8'
    });
    expect(result).toContain('已成功生成');
    expect(result).toContain('0 个错误');
  });
});
