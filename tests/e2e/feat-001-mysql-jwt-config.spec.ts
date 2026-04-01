/**
 * FEAT-001: 后端 MySQL + JWT 配置 - 静态验证
 * ⚠️ 仅适用于：后端配置变更
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-001: 后端 MySQL + JWT 配置', () => {
  const projectRoot = path.join(__dirname, '../../');
  const serverPath = path.join(projectRoot, 'Pocket.Server');

  test('1. 检查 MySql.EntityFrameworkCore 包引用', async () => {
    const csprojPath = path.join(serverPath, 'Pocket.Server.EntityFramework.Core/Pocket.Server.EntityFramework.Core.csproj');
    expect(fs.existsSync(csprojPath)).toBeTruthy();
    const content = fs.readFileSync(csprojPath, 'utf-8');
    expect(content).toContain('MySql.EntityFrameworkCore');
  });

  test('2. 检查 DefaultDbContext 使用 MySQL 提供程序', async () => {
    const dbContextPath = path.join(serverPath, 'Pocket.Server.EntityFramework.Core/DbContexts/DefaultDbContext.cs');
    expect(fs.existsSync(dbContextPath)).toBeTruthy();
    const content = fs.readFileSync(dbContextPath, 'utf-8');
    expect(content).toContain('DbProvider.MySql');
    expect(content).toContain('Pocket.Server');
  });

  test('3. 检查 appsettings.json 包含 JWT 配置', async () => {
    const settingsPath = path.join(serverPath, 'Pocket.Server.Web.Entry/appsettings.json');
    expect(fs.existsSync(settingsPath)).toBeTruthy();
    const content = fs.readFileSync(settingsPath, 'utf-8');
    const json = JSON.parse(content);
    expect(json.JWTSettings).toBeDefined();
    expect(json.JWTSettings.ValidateIssuerSigningKey).toBe(true);
    expect(json.JWTSettings.IssuerSigningKey).toBeTruthy();
    expect(json.ConnectionStrings).toBeDefined();
  });

  test('4. 检查 appsettings.Development.json 连接字符串', async () => {
    const devSettingsPath = path.join(serverPath, 'Pocket.Server.Web.Entry/appsettings.Development.json');
    expect(fs.existsSync(devSettingsPath)).toBeTruthy();
    const content = fs.readFileSync(devSettingsPath, 'utf-8');
    const json = JSON.parse(content);
    expect(json.ConnectionStrings).toBeDefined();
    expect(json.ConnectionStrings['Pocket.Server']).toBeDefined();
  });

  test('5. 验证后端编译成功', async () => {
    execSync('dotnet build', { cwd: serverPath, stdio: 'pipe' });
  });
});
