/**
 * FEAT-001: 后端基础设施 — 安装 MySQL 提供程序 + 配置连接 + JWT 设置 - 静态验证
 * ⚠️ 仅适用于：后端配置、包引用、连接字符串
 * ❌ 禁止用于：前端页面、后端 API
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-001: 后端基础设施 — MySQL 提供程序 + 配置连接 + JWT 设置', () => {
  const projectRoot = path.join(__dirname, '../../');
  const serverPath = path.join(projectRoot, 'Pocket.Server');

  test('1. 检查 MySql.EntityFrameworkCore 包已安装', async () => {
    const csprojPath = path.join(
      serverPath,
      'Pocket.Server.EntityFramework.Core/Pocket.Server.EntityFramework.Core.csproj'
    );
    const content = fs.readFileSync(csprojPath, 'utf-8');
    expect(content).toContain('MySql.EntityFrameworkCore');
  });

  test('2. 检查 DefaultDbContext 切换为 MySQL 提供程序', async () => {
    const dbCtxPath = path.join(
      serverPath,
      'Pocket.Server.EntityFramework.Core/DbContexts/DefaultDbContext.cs'
    );
    const content = fs.readFileSync(dbCtxPath, 'utf-8');
    expect(content).toContain('DbProvider.MySql');
    expect(content).toContain('AppDbContext');
  });

  test('3. 检查 appsettings.json 包含 JWTSettings 配置', async () => {
    const settingsPath = path.join(
      serverPath,
      'Pocket.Server.Web.Entry/appsettings.json'
    );
    const content = fs.readFileSync(settingsPath, 'utf-8');
    const json = JSON.parse(content);
    expect(json.JWTSettings).toBeDefined();
    expect(json.JWTSettings.ValidateIssuerSigningKey).toBe(true);
    expect(json.JWTSettings.IssuerSigningKey).toBeTruthy();
    expect(json.JWTSettings.IssuerSigningKey.length).toBeGreaterThanOrEqual(32);
    expect(json.JWTSettings.ValidIssuer).toBe('Pocket.Server');
    expect(json.JWTSettings.ValidAudience).toBe('Pocket.Client');
    expect(json.JWTSettings.ExpiredTime).toBeDefined();
  });

  test('4. 检查 appsettings.json 包含 ConnectionStrings.Pocket.Server', async () => {
    const settingsPath = path.join(
      serverPath,
      'Pocket.Server.Web.Entry/appsettings.json'
    );
    const content = fs.readFileSync(settingsPath, 'utf-8');
    const json = JSON.parse(content);
    expect(json.ConnectionStrings).toBeDefined();
    expect(json.ConnectionStrings['Pocket.Server']).toBeTruthy();
    expect(json.ConnectionStrings['Pocket.Server']).toContain('Server=');
  });

  test('5. 检查 appsettings.Development.json 包含开发环境连接字符串', async () => {
    const devSettingsPath = path.join(
      serverPath,
      'Pocket.Server.Web.Entry/appsettings.Development.json'
    );
    const content = fs.readFileSync(devSettingsPath, 'utf-8');
    const json = JSON.parse(content);
    expect(json.ConnectionStrings).toBeDefined();
    expect(json.ConnectionStrings['Pocket.Server']).toBeTruthy();
  });

  test('6. 验证 dotnet build 成功', async () => {
    const result = execSync('dotnet build', {
      cwd: serverPath,
      stdio: 'pipe',
      encoding: 'utf-8'
    });
    expect(result).toContain('已成功生成');
    expect(result).not.toContain('错误');
  });
});
