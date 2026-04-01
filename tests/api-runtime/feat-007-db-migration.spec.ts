/**
 * FEAT-007: 数据库迁移 + Swagger 验证 - API 运行时验证
 * 验证 EF Core 迁移文件存在、迁移应用到数据库、Swagger 显示所有 API 端点
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';
const TEST_USERNAME = process.env.TEST_USERNAME || 'admin';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'admin123';

test.describe('FEAT-007: 数据库迁移 + Swagger 验证', () => {

  // ===== 1. 迁移文件静态检查 =====
  test('1. 检查迁移文件存在', async () => {
    const projectRoot = path.join(__dirname, '../../');
    const migrationsDir = path.join(
      projectRoot,
      'Pocket.Server/Pocket.Server.Database.Migrations/Migrations'
    );
    expect(fs.existsSync(migrationsDir)).toBeTruthy();

    const files = fs.readdirSync(migrationsDir);
    // 至少有 InitAuth 迁移文件和 Snapshot
    const migrationFiles = files.filter(f => f.includes('InitAuth') && !f.endsWith('.Designer.cs'));
    expect(migrationFiles.length).toBeGreaterThanOrEqual(1);

    const snapshotFiles = files.filter(f => f.includes('ModelSnapshot'));
    expect(snapshotFiles.length).toBeGreaterThanOrEqual(1);
  });

  test('2. 迁移文件包含正确的表定义', async () => {
    const projectRoot = path.join(__dirname, '../../');
    const migrationsDir = path.join(
      projectRoot,
      'Pocket.Server/Pocket.Server.Database.Migrations/Migrations'
    );
    const files = fs.readdirSync(migrationsDir);
    const migrationFile = files.find(f => f.includes('InitAuth') && !f.endsWith('.Designer.cs'));
    expect(migrationFile).toBeTruthy();

    const content = fs.readFileSync(path.join(migrationsDir, migrationFile), 'utf-8');

    // 验证4张表
    expect(content).toContain('"Permission"');
    expect(content).toContain('"Role"');
    expect(content).toContain('"RolePermission"');
    expect(content).toContain('"User"');

    // 验证唯一索引
    expect(content).toContain('IX_Permission_Code');
    expect(content).toContain('IX_Role_Code');
    expect(content).toContain('IX_User_Username');

    // 验证复合主键
    expect(content).toContain('PK_RolePermission');

    // 验证外键
    expect(content).toContain('FK_User_Role_RoleId');
    expect(content).toContain('FK_Permission_Permission_ParentId');
    expect(content).toContain('FK_RolePermission_Permission_PermissionId');
    expect(content).toContain('FK_RolePermission_Role_RoleId');
  });

  test('3. Startup.cs 已移除 EnsureDeleted/EnsureCreated', async () => {
    const projectRoot = path.join(__dirname, '../../');
    const startupPath = path.join(
      projectRoot,
      'Pocket.Server/Pocket.Server.Web.Core/Startup.cs'
    );
    const content = fs.readFileSync(startupPath, 'utf-8');
    expect(content).not.toContain('EnsureDeleted');
    expect(content).not.toContain('EnsureCreated');
  });

  test('4. Migrations 项目包含 Design 包引用', async () => {
    const projectRoot = path.join(__dirname, '../../');
    const csprojPath = path.join(
      projectRoot,
      'Pocket.Server/Pocket.Server.Database.Migrations/Pocket.Server.Database.Migrations.csproj'
    );
    const content = fs.readFileSync(csprojPath, 'utf-8');
    expect(content).toContain('Microsoft.EntityFrameworkCore.Design');
  });

  // ===== 5. Swagger 运行时验证 =====
  test('5. Swagger UI 页面可访问', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/index.html`);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain('swagger');
  });

  test('6. Swagger JSON 包含所有 API 端点', async ({ request }) => {
    const response = await request.get(`${API_BASE}/swagger/Default/swagger.json`);
    expect(response.status()).toBe(200);
    const spec = await response.json();

    const paths = Object.keys(spec.paths);

    // Auth 端点
    expect(paths).toContain('/api/auth/login');
    expect(paths).toContain('/api/auth/current-user');

    // User 端点
    expect(paths).toContain('/api/user/list');
    expect(paths).toContain('/api/user/by-id');
    expect(paths).toContain('/api/user/post');
    expect(paths).toContain('/api/user/put');
    expect(paths).toContain('/api/user/delete');
    expect(paths).toContain('/api/user/reset-password');

    // Role 端点
    expect(paths).toContain('/api/role/list');
    expect(paths).toContain('/api/role/by-id');
    expect(paths).toContain('/api/role/all');
    expect(paths).toContain('/api/role/post');
    expect(paths).toContain('/api/role/put');
    expect(paths).toContain('/api/role/delete');
    expect(paths).toContain('/api/role/permissions');

    // Permission 端点
    expect(paths).toContain('/api/permission/tree');
    expect(paths).toContain('/api/permission/user-codes');
  });

  // ===== 7. 数据库迁移后 API 冒烟测试 =====
  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: TEST_USERNAME, password: TEST_PASSWORD }
    });
    expect(loginResponse.status()).toBe(200);
    const loginOutput = await loginResponse.json();
    return loginOutput.token;
  }

  test('7. 登录 API 正常（迁移后数据库）', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: TEST_USERNAME, password: TEST_PASSWORD }
    });
    expect(response.status()).toBe(200);
    // [NonUnify] 直接返回 LoginOutput，不包装 succeeded/data
    const loginOutput = await response.json();
    expect(loginOutput.token).toBeTruthy();
    expect(loginOutput.userId).toBe(1001);
    expect(loginOutput.roleCode).toBe('ADMIN');
  });

  test('8. 用户列表 API 正常（迁移后数据）', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/user/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.totalItemCount).toBeGreaterThanOrEqual(1);
  });

  test('9. 角色列表 API 正常（迁移后数据）', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/role/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.totalItemCount).toBeGreaterThanOrEqual(1);
  });

  test('10. 权限树 API 正常（迁移后数据）', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/permission/tree`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.length).toBeGreaterThanOrEqual(1);
  });
});
