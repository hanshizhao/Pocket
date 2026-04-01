/**
 * FEAT-011: 主数据实体定义 - 静态验证
 * 验证 Material / Equipment / ProcessNode / ProcessGroup / ProcessMapping / ProcessNodeEquipment / SystemParameter / WeighingBinConfig
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-011: 主数据实体定义', () => {
  const projectRoot = path.join(__dirname, '../../');
  const entityPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Entities';
  const configPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/Configs';
  const dbContextPath = 'Pocket.Server/Pocket.Server.EntityFramework.Core/DbContexts/DefaultDbContext.cs';

  test('1. Material 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'Material.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class Material : BaseEntity');
    expect(content).toContain('int Type');
    expect(content).toContain('string Code');
    expect(content).toContain('string Name');
    expect(content).toContain('string Origin');
    expect(content).toContain('string Brand');
    expect(content).toContain('string Unit');
    expect(content).toContain('decimal UnitPrice');
    expect(content).toContain('string Remark');
    expect(content).toContain('bool IsDeleted');
  });

  test('2. Material 配置 — Code 唯一索引 + HasQueryFilter 软删除', async () => {
    const file = path.join(projectRoot, configPath, 'MaterialConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('HasIndex(m => m.Code).IsUnique()');
    expect(content).toContain('HasQueryFilter(m => !m.IsDeleted)');
    expect(content).toContain('ToTable("Material")');
  });

  test('3. Equipment 实体文件存在且包含必要属性', async () => {
    const file = path.join(projectRoot, entityPath, 'Equipment.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class Equipment : BaseEntity');
    expect(content).toContain('string Code');
    expect(content).toContain('string Name');
    expect(content).toContain('string Remark');
  });

  test('4. Equipment 配置 — Code/Name 唯一索引', async () => {
    const file = path.join(projectRoot, configPath, 'EquipmentConfig.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('HasIndex(e => e.Code).IsUnique()');
    expect(content).toContain('HasIndex(e => e.Name).IsUnique()');
    expect(content).toContain('ToTable("Equipment")');
  });

  test('5. ProcessNode 实体存在且包含导航属性', async () => {
    const file = path.join(projectRoot, entityPath, 'ProcessNode.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class ProcessNode : BaseEntity');
    expect(content).toContain('int Sequence');
    expect(content).toContain('string Code');
    expect(content).toContain('string Name');
    expect(content).toContain('List<ProcessMapping> ProcessMappings');
    expect(content).toContain('List<ProcessNodeEquipment> NodeEquipments');
  });

  test('6. ProcessGroup 实体存在且包含导航属性', async () => {
    const file = path.join(projectRoot, entityPath, 'ProcessGroup.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('class ProcessGroup : BaseEntity');
    expect(content).toContain('string Code');
    expect(content).toContain('string Name');
    expect(content).toContain('List<ProcessMapping> ProcessMappings');
  });

  test('7. ProcessMapping 复合主键实体', async () => {
    const file = path.join(projectRoot, entityPath, 'ProcessMapping.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('long ProcessGroupId');
    expect(content).toContain('long ProcessNodeId');
    expect(content).toContain('int SortOrder');

    const configFile = path.join(projectRoot, configPath, 'ProcessMappingConfig.cs');
    expect(fs.existsSync(configFile)).toBeTruthy();
    const configContent = fs.readFileSync(configFile, 'utf-8');
    expect(configContent).toContain('HasKey(m => new { m.ProcessGroupId, m.ProcessNodeId })');
  });

  test('8. ProcessNodeEquipment 复合主键实体', async () => {
    const file = path.join(projectRoot, entityPath, 'ProcessNodeEquipment.cs');
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('long ProcessNodeId');
    expect(content).toContain('long EquipmentId');

    const configFile = path.join(projectRoot, configPath, 'ProcessNodeEquipmentConfig.cs');
    expect(fs.existsSync(configFile)).toBeTruthy();
    const configContent = fs.readFileSync(configFile, 'utf-8');
    expect(configContent).toContain('HasKey(ne => new { ne.ProcessNodeId, ne.EquipmentId })');
  });

  test('9. SystemParameter 和 WeighingBinConfig 实体', async () => {
    const spFile = path.join(projectRoot, entityPath, 'SystemParameter.cs');
    expect(fs.existsSync(spFile)).toBeTruthy();
    const spContent = fs.readFileSync(spFile, 'utf-8');
    expect(spContent).toContain('class SystemParameter : BaseEntity');
    expect(spContent).toContain('string Key');
    expect(spContent).toContain('string Value');
    expect(spContent).toContain('string Description');

    const wbFile = path.join(projectRoot, entityPath, 'WeighingBinConfig.cs');
    expect(fs.existsSync(wbFile)).toBeTruthy();
    const wbContent = fs.readFileSync(wbFile, 'utf-8');
    expect(wbContent).toContain('class WeighingBinConfig : BaseEntity');
    expect(wbContent).toContain('int BinNumber');
    expect(wbContent).toContain('string Name');
  });

  test('10. DefaultDbContext 包含复合主键 DbSet', async () => {
    const file = path.join(projectRoot, dbContextPath);
    expect(fs.existsSync(file)).toBeTruthy();
    const content = fs.readFileSync(file, 'utf-8');
    expect(content).toContain('DbSet<ProcessMapping>');
    expect(content).toContain('DbSet<ProcessNodeEquipment>');
  });

  test('11. 后端项目编译成功', async () => {
    const serverPath = path.join(projectRoot, 'Pocket.Server');
    const result = execSync('dotnet build', {
      cwd: serverPath,
      stdio: 'pipe',
      encoding: 'utf-8'
    });
    expect(result).toContain('已成功生成');
    expect(result).toContain('0 个错误');
  });
});
