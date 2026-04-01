/**
 * FEAT-006: 后端种子数据 - 静态验证
 * ⚠️ 仅适用于：种子数据代码验证
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-006: 后端种子数据', () => {
  const projectRoot = path.join(__dirname, '../../');
  const serverPath = path.join(projectRoot, 'Pocket.Server');

  test('1. 检查 SeedDataService 文件存在', async () => {
    const seedPath = path.join(serverPath, 'Pocket.Server.Application/Seed/SeedDataService.cs');
    expect(fs.existsSync(seedPath)).toBeTruthy();
  });

  test('2. 检查种子数据包含关键实体', async () => {
    const content = fs.readFileSync(
      path.join(serverPath, 'Pocket.Server.Application/Seed/SeedDataService.cs'), 'utf-8'
    );
    expect(content).toContain('SeedPermissions');
    expect(content).toContain('SeedRoles');
    expect(content).toContain('SeedAdminUser');
    expect(content).toContain('ADMIN');
    expect(content).toContain('admin');
  });

  test('3. 检查 Startup.cs 触发种子数据', async () => {
    const startupPath = path.join(serverPath, 'Pocket.Server.Web.Core/Startup.cs');
    const content = fs.readFileSync(startupPath, 'utf-8');
    expect(content).toContain('SeedDataService');
  });

  test('4. 验证后端编译成功', async () => {
    execSync('dotnet build', { cwd: serverPath, stdio: 'pipe' });
  });
});
