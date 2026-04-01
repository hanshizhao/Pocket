/**
 * FEAT-011: E2E 完整流程验证 - 登录 + 用户 + 角色管理全流程
 * ✅ 适用于：P1 阶段完整集成验证
 */
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-011: P1 完整流程验证', () => {
  const testUser = {
    username: `e2e_user_${Date.now()}`,
    password: 'Test@123456',
    realName: 'E2E测试用户',
    department: '测试部',
  };

  const testRole = {
    name: `E2E测试角色_${Date.now()}`,
    code: `E2E_TEST_${Date.now()}`,
    description: 'E2E 自动创建的测试角色',
  };

  /**
   * 辅助函数：登录
   */
  async function login(page: any) {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForSelector('input', { timeout: 10000 });
    await page.fill('input[placeholder*="用户名"], input[type="text"]', 'admin');
    await page.fill('input[placeholder*="密码"], input[type="password"]', 'admin123');
    await page.click('button[type="submit"], button:has-text("登录")');
    await page.waitForURL(/dashboard|index/, { timeout: 15000 });
  }

  // ---- 登录验证 ----
  test('1. Admin 登录成功并跳转', async ({ page }) => {
    await login(page);
    expect(page.url()).not.toContain('/login');
  });

  test('2. 侧边栏包含系统管理', async ({ page }) => {
    await login(page);

    const sidebar = page.locator('.t-menu, aside, [class*="sidebar"], [class*="menu"]');
    const menuText = await sidebar.textContent();
    expect(menuText).toContain('系统管理');
  });

  // ---- 用户管理 CRUD ----
  test('3. 用户管理 - 创建新用户', async ({ page, request }) => {
    // 通过 API 创建角色（先确保有角色可用）
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    const { data } = await loginRes.json();
    const token = data.token;

    // 获取角色列表
    const rolesRes = await request.get(`${API_BASE}/api/role/get-list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { pageNumber: 1, pageSize: 1 }
    });
    const rolesData = await rolesRes.json();
    const roleId = rolesData.data.items[0]?.id;

    // 创建用户
    const createRes = await request.post(`${API_BASE}/api/user/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { ...testUser, roleId }
    });

    expect(createRes.status()).toBe(200);
    const result = await createRes.json();
    expect(result.succeeded).toBe(true);
  });

  test('4. 新用户可正常登录', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForSelector('input', { timeout: 10000 });
    await page.fill('input[placeholder*="用户名"], input[type="text"]', testUser.username);
    await page.fill('input[placeholder*="密码"], input[type="password"]', testUser.password);
    await page.click('button[type="submit"], button:has-text("登录")');
    await page.waitForURL(/dashboard|index/, { timeout: 15000 });
    expect(page.url()).not.toContain('/login');
  });

  // ---- 角色管理 ----
  test('5. 角色管理 - 创建角色', async ({ request }) => {
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    const { data } = await loginRes.json();
    const token = data.token;

    const createRes = await request.post(`${API_BASE}/api/role/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { ...testRole, permissionIds: [] }
    });

    expect(createRes.status()).toBe(200);
  });

  // ---- 认证保护 ----
  test('6. 未登录访问受保护页面被重定向', async ({ page }) => {
    // 清除 localStorage
    await page.goto(`${BASE_URL}/login`);
    await page.evaluate(() => localStorage.clear());

    await page.goto(`${BASE_URL}/system/user`);
    await page.waitForLoadState('networkidle');

    expect(page.url()).toContain('/login');
  });
});
