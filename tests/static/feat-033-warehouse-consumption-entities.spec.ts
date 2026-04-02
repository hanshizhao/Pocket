/**
 * FEAT-033: WarehouseEntry + MaterialConsumption 实体 + ContractColor 扩展 - 静态验证
 * 验证 2 个新实体 + 2 个新配置 + ContractColor 扩展字段 + ContractColorConfig 更新
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-033: WarehouseEntry + MaterialConsumption 实体 + ContractColor 扩展', () => {
  const projectRoot = path.join(__dirname, '../../');
  const entityPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Entities';
  const configPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Configs';

  // ── WarehouseEntry 实体 ──
  test('1. WarehouseEntry 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'WarehouseEntry.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class WarehouseEntry : BaseEntity');
    // FK
    expect(content).toContain('long ContractId');
    expect(content).toContain('long ColorId');
    // 基本信息
    expect(content).toContain('string OrderNo');
    expect(content).toContain('string ColorName');
    // 质检数据
    expect(content).toContain('decimal RollFirstGrade');
    expect(content).toContain('decimal RollCount');
    expect(content).toContain('decimal? GradedProduct');
    expect(content).toContain('decimal? SeparateFabric');
    expect(content).toContain('string Rework');
    expect(content).toContain('decimal? InternalTransfer');
    expect(content).toContain('decimal? MillDowngrade');
    expect(content).toContain('decimal? EdgeFabric');
    expect(content).toContain('decimal? PendingRedye');
    expect(content).toContain('string RedyeReason');
    expect(content).toContain('string GradeReason');
    // 操作信息
    expect(content).toContain('string OperatorName');
    expect(content).toContain('DateTimeOffset EntryDate');
    // 导航属性
    expect(content).toContain('Contract Contract');
    expect(content).toContain('ContractColor Color');
  });

  test('2. WarehouseEntry 配置 — ContractId+ColorId 复合索引 + EntryDate 索引', async () => {
    const file = path.join(projectRoot, configPath, 'WarehouseEntryConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("WarehouseEntry")');
    expect(content).toContain('HasIndex(e => new { e.ContractId, e.ColorId })');
    expect(content).toContain('HasIndex(e => e.EntryDate)');
    expect(content).toContain('HasPrecision(18, 2)');
  });

  // ── MaterialConsumption 实体 ──
  test('3. MaterialConsumption 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'MaterialConsumption.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class MaterialConsumption : BaseEntity');
    // FK
    expect(content).toContain('long ColorId');
    expect(content).toContain('long MaterialId');
    // 消耗数据
    expect(content).toContain('decimal MaterialPrice');
    expect(content).toContain('decimal ConsumedQty');
    expect(content).toContain('string OperatorName');
    // 软删除
    expect(content).toContain('bool IsDeleted');
    // 导航属性
    expect(content).toContain('ContractColor Color');
    expect(content).toContain('Material Material');
  });

  test('4. MaterialConsumption 配置 — ColorId 索引 + 软删除过滤器', async () => {
    const file = path.join(projectRoot, configPath, 'MaterialConsumptionConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("MaterialConsumption")');
    expect(content).toContain('HasIndex(e => e.ColorId)');
    expect(content).toContain('HasPrecision(18, 2)');
    expect(content).toContain('HasQueryFilter(e => !e.IsDeleted)');
  });

  // ── ContractColor 扩展 ──
  test('5. ContractColor 实体已扩展累计/成本/并发字段', async () => {
    const file = path.join(projectRoot, entityPath, 'ContractColor.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    // CompletionStatus 类型变更：int? → string
    expect(content).toContain('string CompletionStatus');
    expect(content).not.toContain('int? CompletionStatus');
    // 累计字段
    expect(content).toContain('decimal CumulativeTotal');
    expect(content).toContain('decimal CumulativeFirstGrade');
    // 成本字段
    expect(content).toContain('decimal Cost');
    expect(content).toContain('decimal? OtherCost');
    // 乐观并发
    expect(content).toContain('byte[] RowVersion');
  });

  test('6. ContractColorConfig 已更新 — CompletionStatus + 精度 + RowVersion 并发', async () => {
    const file = path.join(projectRoot, configPath, 'ContractColorConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('CompletionStatus');
    expect(content).toContain('HasMaxLength(20)');
    expect(content).toContain('CumulativeTotal');
    expect(content).toContain('HasPrecision(18, 2)');
    expect(content).toContain('CumulativeFirstGrade');
    expect(content).toContain('Cost');
    expect(content).toContain('OtherCost');
    expect(content).toContain('IsRowVersion()');
    expect(content).toContain('IsConcurrencyToken()');
  });

  // ── 编译验证 ──
  test('7. EntityFramework.Core 项目编译成功', async () => {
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
