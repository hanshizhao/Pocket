/**
 * FEAT-006: 后端种子数据 — Admin/Role/Permission 初始数据（使用硬编码 ID 协调依赖链）
 * ⚠️ SeedDataService 使用硬编码 ID 解决跨实体依赖问题
 * ❌ IEntitySeedData 无法保证执行顺序，不适用于本场景
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-006: 后端种子数据', () => {
  const projectRoot = path.join(__dirname, '../../');
  const serverPath = path.join(projectRoot, 'Pocket.Server');

  const seedPath = path.join(serverPath, 'Pocket.Server.Application/Seed/SeedDataService.cs');

  test('1. 检查 SeedDataService 文件存在', async () => {
    expect(fs.existsSync(seedPath)).toBeTruthy();
  });

  test('2. 检查种子数据包含关键实体', async () => {
    const content = fs.readFileSync(seedPath, 'utf-8');
    expect(content).toContain('SeedPermissions');
    expect(content).toContain('SeedRoles');
    expect(content).toContain('SeedAdminUser');
    expect(content).toContain('ADMIN');
    expect(content).toContain('admin');
  });

  test('3. 检查硬编码 ID（与雪花 ID 不冲突）', async () => {
    const content = fs.readFileSync(seedPath, 'utf-8');
    // 小整数 ID 不会与雪花 ID（19 位大数）冲突
    expect(content).toContain('AdminRoleId');
    expect(content).toMatch(/Id\s*=\s*\d+/); // 硬编码 ID 格式
  });

  test('4. 检查 Startup.cs 触发种子数据', async () => {
    const startupPath = path.join(serverPath, 'Pocket.Server.Web.Core/Startup.cs');
    const content = fs.readFileSync(startupPath, 'utf-8');
    expect(content).toContain('SeedDataService');
  });

  test('5. 验证后端编译成功', async () => {
    execSync('dotnet build', { cwd: serverPath, stdio: 'pipe' });
  });
});
