/**
 * FEAT-002: 后端实体 - 静态验证
 * ⚠️ 仅适用于：后端实体、EF Core 配置
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-002: 后端实体', () => {
  const projectRoot = path.join(__dirname, '../../');
  const serverPath = path.join(projectRoot, 'Pocket.Server');

  const entityFiles = [
    'Pocket.Server.Core/Entities/BaseEntity.cs',
    'Pocket.Server.EntityFramework.Core/Entities/User.cs',
    'Pocket.Server.EntityFramework.Core/Entities/Role.cs',
    'Pocket.Server.EntityFramework.Core/Entities/Permission.cs',
    'Pocket.Server.EntityFramework.Core/Entities/RolePermission.cs',
  ];

  const configFiles = [
    'Pocket.Server.EntityFramework.Core/Configs/UserConfig.cs',
    'Pocket.Server.EntityFramework.Core/Configs/RoleConfig.cs',
    'Pocket.Server.EntityFramework.Core/Configs/PermissionConfig.cs',
    'Pocket.Server.EntityFramework.Core/Configs/RolePermissionConfig.cs',
  ];

  test('1. 检查实体文件存在', async () => {
    entityFiles.forEach(file => {
      const fullPath = path.join(serverPath, file);
      expect(fs.existsSync(fullPath)).toBeTruthy(`Missing entity file: ${file}`);
    });
  });

  test('2. 检查 EF Core 配置文件存在', async () => {
    configFiles.forEach(file => {
      const fullPath = path.join(serverPath, file);
      expect(fs.existsSync(fullPath)).toBeTruthy(`Missing config file: ${file}`);
    });
  });

  test('3. 检查 User 实体关键属性', async () => {
    const content = fs.readFileSync(path.join(serverPath, 'Pocket.Server.EntityFramework.Core/Entities/User.cs'), 'utf-8');
    expect(content).toContain('Username');
    expect(content).toContain('Password');
    expect(content).toContain('RealName');
    expect(content).toContain('RoleId');
    expect(content).toContain('BaseEntity');
  });

  test('4. 检查 DefaultDbContext 注册 DbSet', async () => {
    const content = fs.readFileSync(path.join(serverPath, 'Pocket.Server.EntityFramework.Core/DbContexts/DefaultDbContext.cs'), 'utf-8');
    expect(content).toContain('DbSet<User>');
    expect(content).toContain('DbSet<Role>');
    expect(content).toContain('DbSet<Permission>');
    expect(content).toContain('DbSet<RolePermission>');
    expect(content).toContain('ApplyConfigurationsFromAssembly');
  });

  test('5. 验证后端编译成功', async () => {
    execSync('dotnet build', { cwd: serverPath, stdio: 'pipe' });
  });
});
