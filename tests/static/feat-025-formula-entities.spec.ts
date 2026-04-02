/**
 * FEAT-025: 处方相关实体定义 - 静态验证
 * 验证 Formula / FormulaDye / FormulaAuxiliary / FormulaCorrection / ProcessExecutionSheet 及 5 个配置
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-025: 处方相关实体定义', () => {
  const projectRoot = path.join(__dirname, '../../');
  const entityPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Entities';
  const configPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Configs';

  // ── Formula 实体 ──
  test('1. Formula 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'Formula.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class Formula : BaseEntity');
    // FK
    expect(content).toContain('long ColorId');
    // 基本信息
    expect(content).toContain('string OrderNo');
    expect(content).toContain('string Customer');
    expect(content).toContain('string Spec');
    expect(content).toContain('string Shade');
    // 工艺参数
    expect(content).toContain('int Type');
    expect(content).toContain('decimal? Volume');
    expect(content).toContain('string Equipment');
    expect(content).toContain('string Speed');
    // 状态
    expect(content).toContain('int Status');
    expect(content).toContain('DateTimeOffset? PostDate');
    // 导航属性
    expect(content).toContain('ContractColor Color');
    expect(content).toContain('List<FormulaDye> Dyes');
    expect(content).toContain('List<FormulaAuxiliary> Auxiliaries');
    expect(content).toContain('ProcessExecutionSheet ExecutionSheet');
  });

  test('2. Formula 配置 — ColorId/Status 索引 + 关联关系', async () => {
    const file = path.join(projectRoot, configPath, 'FormulaConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("Formula")');
    expect(content).toContain('HasIndex(f => f.ColorId)');
    expect(content).toContain('HasIndex(f => f.Status)');
    // 关联色位 — Restrict
    expect(content).toContain('HasOne(f => f.Color)');
    expect(content).toContain('DeleteBehavior.Restrict');
    // 染料明细 — Cascade
    expect(content).toContain('HasMany(f => f.Dyes)');
    expect(content).toContain('HasMany(f => f.Auxiliaries)');
    // 工艺执行单 1:1
    expect(content).toContain('HasOne(f => f.ExecutionSheet)');
    expect(content).toContain('ProcessExecutionSheet');
  });

  // ── FormulaDye 实体 ──
  test('3. FormulaDye 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'FormulaDye.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class FormulaDye : BaseEntity');
    expect(content).toContain('long FormulaId');
    expect(content).toContain('long MaterialId');
    expect(content).toContain('decimal Usage');
    expect(content).toContain('decimal Concentration');
    expect(content).toContain('decimal? OriginalConc');
    // 导航属性
    expect(content).toContain('Formula Formula');
    expect(content).toContain('Material Material');
    expect(content).toContain('List<FormulaCorrection> Corrections');
  });

  test('4. FormulaDye 配置 — 索引 + 精度 + 级联', async () => {
    const file = path.join(projectRoot, configPath, 'FormulaDyeConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("FormulaDye")');
    expect(content).toContain('HasIndex(d => d.FormulaId)');
    expect(content).toContain('HasIndex(d => d.MaterialId)');
    // 精度
    expect(content).toContain('HasPrecision(18, 4)');
    // 物料 — Restrict
    expect(content).toContain('HasOne(d => d.Material)');
    expect(content).toContain('DeleteBehavior.Restrict');
    // 修正记录 — Cascade
    expect(content).toContain('HasMany(d => d.Corrections)');
    expect(content).toContain('DeleteBehavior.Cascade');
  });

  // ── FormulaAuxiliary 实体 ──
  test('5. FormulaAuxiliary 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'FormulaAuxiliary.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class FormulaAuxiliary : BaseEntity');
    expect(content).toContain('long FormulaId');
    expect(content).toContain('long MaterialId');
    expect(content).toContain('decimal Usage');
    // 导航属性
    expect(content).toContain('Formula Formula');
    expect(content).toContain('Material Material');
  });

  test('6. FormulaAuxiliary 配置 — FormulaId 索引 + 精度', async () => {
    const file = path.join(projectRoot, configPath, 'FormulaAuxiliaryConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("FormulaAuxiliary")');
    expect(content).toContain('HasIndex(a => a.FormulaId)');
    expect(content).toContain('HasPrecision(18, 4)');
    expect(content).toContain('HasOne(a => a.Material)');
  });

  // ── FormulaCorrection 实体 ──
  test('7. FormulaCorrection 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'FormulaCorrection.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class FormulaCorrection : BaseEntity');
    expect(content).toContain('long FormulaDyeId');
    expect(content).toContain('long MaterialId');
    expect(content).toContain('decimal Coefficient');
    expect(content).toContain('decimal CorrectedConc');
    expect(content).toContain('string Status');
    // 导航属性
    expect(content).toContain('FormulaDye FormulaDye');
    expect(content).toContain('Material Material');
  });

  test('8. FormulaCorrection 配置 — FormulaDyeId 索引 + 精度', async () => {
    const file = path.join(projectRoot, configPath, 'FormulaCorrectionConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("FormulaCorrection")');
    expect(content).toContain('HasIndex(c => c.FormulaDyeId)');
    expect(content).toContain('HasPrecision(18, 4)');
    expect(content).toContain('HasOne(c => c.Material)');
  });

  // ── ProcessExecutionSheet 实体 ──
  test('9. ProcessExecutionSheet 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'ProcessExecutionSheet.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class ProcessExecutionSheet : BaseEntity');
    expect(content).toContain('long FormulaId');
    // 工艺参数
    expect(content).toContain('string VacuumTemp');
    expect(content).toContain('string PHValue');
    expect(content).toContain('decimal? MaterialQty');
    expect(content).toContain('decimal? CombinedQty');
    expect(content).toContain('decimal? LiquidQty');
    expect(content).toContain('string PostTreat1');
    expect(content).toContain('string OperatorName');
    expect(content).toContain('DateTimeOffset? OperationDate');
    // 导航
    expect(content).toContain('Formula Formula');
  });

  test('10. ProcessExecutionSheet 配置 — FormulaId 唯一索引', async () => {
    const file = path.join(projectRoot, configPath, 'ProcessExecutionSheetConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('ToTable("ProcessExecutionSheet")');
    expect(content).toContain('HasIndex(e => e.FormulaId).IsUnique()');
    expect(content).toContain('HasPrecision(18, 4)');
  });

  // ── 编译验证 ──
  test('11. EntityFramework.Core 项目编译成功', async () => {
    const csproj = path.join(projectRoot, 'Pocket.Server/Pocket.Server.EntityFramework.Core/Pocket.Server.EntityFramework.Core.csproj');
    const result = execSync('dotnet build', {
      cwd: path.dirname(csproj),
      stdio: 'pipe',
      encoding: 'utf-8'
    });
    expect(result).toContain('已成功生成');
    expect(result).toContain('0 个错误');
  });
});
