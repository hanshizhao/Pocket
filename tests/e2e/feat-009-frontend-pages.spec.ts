/**
 * FEAT-009: 用户管理 + 角色管理页面 - E2E 测试
 */
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://127.0.0.1:5000';

async function loginAndNavigate(page: any, targetPath: string) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForSelector('input[placeholder*="请输入账号"]', { timeout: 10000 });
  await page.fill('input[placeholder*="请输入账号"]', 'admin');
  await page.fill('input[placeholder*="请输入登录密码"]', 'admin123');
  await page.click('button[type="submit"]');
  await page.waitForURL(/dashboard/, { timeout: 15000 });
  await page.goto(`${BASE_URL}${targetPath}`);
  await page.waitForLoadState('networkidle');
}

// ========== 用户管理页面 ==========

test.describe('FEAT-009: 用户管理页面', () => {
  test('1. 页面可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await expect(page.locator('.t-card')).toBeVisible({ timeout: 10000 });

    const criticalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('Warning:'),
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('2. 核心元素可见 - 表格和搜索栏', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    // 表格可见
    const table = page.locator('.t-table');
    await expect(table).toBeVisible({ timeout: 10000 });

    // 搜索栏
    await expect(page.locator('input[placeholder="用户名"]')).toBeVisible();
    await expect(page.locator('input[placeholder="真实姓名"]')).toBeVisible();
    await expect(page.locator('input[placeholder="部门"]')).toBeVisible();

    // 新增按钮
    await expect(page.locator('button:has-text("新增用户")')).toBeVisible();
  });

  test('3. 数据加载 - 用户列表显示', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    // 表格应有数据（至少 admin 用户）
    const table = page.locator('.t-table');
    await expect(table).toBeVisible({ timeout: 10000 });
    const rows = table.locator('tbody tr');
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThanOrEqual(1);
  });

  test('4. 新增用户 - 表单提交', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    await page.click('button:has-text("新增用户")');
    // 等待弹窗出现
    await page.waitForSelector('.t-dialog__body', { timeout: 5000 });

    // 填写表单
    await page.fill('.t-dialog input[placeholder="请输入用户名"]', 'e2e_test_user');
    await page.fill('.t-dialog input[placeholder="请输入密码"]', 'Test123456');
    await page.fill('.t-dialog input[placeholder="请输入真实姓名"]', 'E2E测试用户');
    await page.fill('.t-dialog input[placeholder="请输入手机号"]', '13800000001');
    await page.fill('.t-dialog input[placeholder="请输入部门"]', '测试部');

    // 提交
    await page.click('.t-dialog button[type="submit"]');

    // 验证成功提示
    await expect(page.locator('.t-message')).toBeVisible({ timeout: 10000 });
  });

  test('5. 搜索功能 - 用户名搜索', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    // 搜索 admin 用户
    await page.fill('input[placeholder="用户名"]', 'admin');
    await page.click('button:has-text("查询")');

    // 等待 API 响应后表格刷新
    const rows = page.locator('.t-table tbody tr');
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThanOrEqual(1);
  });

  test('6. 搜索重置', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    await page.fill('input[placeholder="用户名"]', 'admin');
    await page.click('button:has-text("重置")');

    // 搜索框应被清空
    await expect(page.locator('input[placeholder="用户名"]')).toHaveValue('');
  });
});

// ========== 角色管理页面 ==========

test.describe('FEAT-009: 角色管理页面', () => {
  test('1. 页面可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');

    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await expect(page.locator('.t-card')).toBeVisible({ timeout: 10000 });

    const criticalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('Warning:'),
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('2. 核心元素可见 - 表格和新增按钮', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');

    // 表格可见
    const table = page.locator('.t-table');
    await expect(table).toBeVisible({ timeout: 10000 });

    // 新增按钮
    await expect(page.locator('button:has-text("新增角色")')).toBeVisible();
  });

  test('3. 数据加载 - 角色列表显示', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');

    const table = page.locator('.t-table');
    await expect(table).toBeVisible({ timeout: 10000 });
    const rows = table.locator('tbody tr');
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThanOrEqual(1);
  });

  test('4. 新增角色 - 表单提交', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');

    await page.click('button:has-text("新增角色")');
    await page.waitForSelector('.t-dialog__body', { timeout: 5000 });

    // 填写表单
    await page.fill('.t-dialog input[placeholder="请输入角色名称"]', 'E2E测试角色');
    await page.fill('.t-dialog input[placeholder="请输入角色编码"]', 'E2E_TEST');
    await page.fill('.t-dialog textarea[placeholder="请输入角色描述"]', 'Playwright测试角色');

    // 提交
    await page.click('.t-dialog button[type="submit"]');

    // 验证成功提示
    await expect(page.locator('.t-message')).toBeVisible({ timeout: 10000 });
  });

  test('5. 权限设置弹窗', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');

    // 等待权限设置链接可见
    const permLink = page.locator('a:has-text("权限设置")').first();
    await expect(permLink).toBeVisible({ timeout: 10000 });
    await permLink.click();

    // 等待权限弹窗（使用更精确的选择器避免匹配到多个 dialog）
    await page.waitForSelector('.t-dialog:has-text("权限设置")', { timeout: 5000 });

    // 验证权限树可见
    const tree = page.locator('.t-tree');
    await expect(tree).toBeVisible({ timeout: 5000 });
  });
});
