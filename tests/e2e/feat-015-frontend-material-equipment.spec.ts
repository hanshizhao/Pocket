/**
 * FEAT-015: 前端 — 物料管理 + 机台管理页面 + API + 路由 - E2E 测试
 */
import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://127.0.0.1:5000';

test.describe('FEAT-015: 物料管理 + 机台管理页面', () => {

  async function loginAndNavigate(page: Page, targetPath: string) {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForSelector('input[placeholder*="请输入账号"]', { timeout: 10000 });
    await page.fill('input[placeholder*="请输入账号"]', 'admin');
    await page.fill('input[placeholder*="请输入登录密码"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/dashboard/, { timeout: 15000 });
    await page.goto(`${BASE_URL}${targetPath}`);
    await page.waitForLoadState('networkidle');
  }

  // ========== 物料管理 ==========

  test('1. 物料页面可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await expect(page.locator('.t-card')).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('Warning:'),
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('2. 物料页面 - 核心元素可见', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    // 搜索栏
    await expect(page.locator('input[placeholder="编码/名称"]')).toBeVisible({ timeout: 5000 });
    // 物料类型下拉（TDesign select 不直接包含文本，检查 placeholder 属性）
    await expect(page.locator('.t-select').first()).toBeVisible();
    // 查询按钮
    await expect(page.locator('button:has-text("查询")')).toBeVisible();
    // 新增按钮
    await expect(page.locator('button:has-text("新增物料")')).toBeVisible();
    // 表格
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
  });

  test('3. 物料页面 - 数据从 API 加载', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    // 等待表格加载完成
    await page.waitForSelector('.t-table', { timeout: 10000 });
    // 表格应有表头（编码、名称、类型等）
    const headerCells = page.locator('.t-table th');
    await expect(headerCells).toHaveCount(10, { timeout: 5000 });
  });

  test('4. 物料新增 - 表单弹窗和提交', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    // 点击新增
    await page.click('button:has-text("新增物料")');

    // 弹窗出现
    await expect(page.locator('.t-dialog__header:has-text("新增物料")')).toBeVisible({ timeout: 5000 });

    // 填写表单
    await page.fill('input[placeholder="请输入物料编码"]', 'TEST-E2E-001');
    await page.fill('input[placeholder="请输入物料名称"]', 'E2E测试物料');
    // 选择物料类型 - 染料（点击弹窗内的 select 打开下拉，默认值 type=1 已是染料，但重新选择确保交互）
    await page.click('.t-dialog .t-select');
    await page.click('.t-select-option:has-text("染料")');

    // 提交
    await page.click('.t-dialog button[type="submit"]');

    // 成功提示
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('5. 物料搜索 - 关键词过滤', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    // 输入搜索关键词
    await page.fill('input[placeholder="编码/名称"]', 'TEST-E2E');
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    // 表格应有数据（前面新增的测试数据）
    const rows = page.locator('.t-table tbody tr');
    await expect(rows.first()).toBeVisible({ timeout: 5000 });
  });

  test('6. 物料编辑 - 表单弹窗回填', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    // 等待数据加载
    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    // 点击第一个编辑链接
    const editLink = page.locator('a:has-text("编辑")').first();
    if (await editLink.isVisible()) {
      await editLink.click();

      // 弹窗出现，标题应为"编辑物料"
      await expect(page.locator('.t-dialog__header:has-text("编辑物料")')).toBeVisible({ timeout: 5000 });

      // 表单应已回填（编码字段不为空）
      const codeInput = page.locator('.t-dialog input[placeholder="请输入物料编码"]');
      await expect(codeInput).not.toBeEmpty();
    }
  });

  test('7. 物料删除 - 确认弹窗', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    const deleteLink = page.locator('a:has-text("删除")').first();
    if (await deleteLink.isVisible()) {
      await deleteLink.click();

      // 确认弹窗出现
      await expect(page.locator('.t-dialog__header:has-text("确认删除")')).toBeVisible({ timeout: 5000 });

      // 取消删除（删除弹窗使用默认 footer，表单弹窗 footer=false，用 .t-dialog__footer 区分）
      const visibleCancel = page.locator('.t-dialog__footer button:has-text("取消")');
      if (await visibleCancel.isVisible()) {
        await visibleCancel.click();
      } else {
        // 回退：按 Escape 关闭弹窗
        await page.keyboard.press('Escape');
      }
    }
  });

  // ========== 机台管理 ==========

  test('8. 机台页面可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/master/equipment');

    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await expect(page.locator('.t-card')).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('Warning:'),
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('9. 机台页面 - 核心元素可见', async ({ page }) => {
    await loginAndNavigate(page, '/master/equipment');

    // 搜索栏
    await expect(page.locator('input[placeholder="编码/名称"]')).toBeVisible({ timeout: 5000 });
    // 新增按钮
    await expect(page.locator('button:has-text("新增机台")')).toBeVisible();
    // 表格
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
  });

  test('10. 机台新增 - 表单弹窗和提交', async ({ page }) => {
    await loginAndNavigate(page, '/master/equipment');

    // 点击新增
    await page.click('button:has-text("新增机台")');

    // 弹窗出现
    await expect(page.locator('.t-dialog__header:has-text("新增机台")')).toBeVisible({ timeout: 5000 });

    // 填写表单
    await page.fill('input[placeholder="请输入机台编码"]', 'EQ-E2E-001');
    await page.fill('input[placeholder="请输入机台名称"]', 'E2E测试机台');

    // 提交
    await page.click('.t-dialog button[type="submit"]');

    // 成功提示
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('11. 机台编辑 - 表单弹窗回填', async ({ page }) => {
    await loginAndNavigate(page, '/master/equipment');

    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    const editLink = page.locator('a:has-text("编辑")').first();
    if (await editLink.isVisible()) {
      await editLink.click();

      await expect(page.locator('.t-dialog__header:has-text("编辑机台")')).toBeVisible({ timeout: 5000 });

      const codeInput = page.locator('.t-dialog input[placeholder="请输入机台编码"]');
      await expect(codeInput).not.toBeEmpty();
    }
  });

  test('12. 机台删除 - 确认弹窗', async ({ page }) => {
    await loginAndNavigate(page, '/master/equipment');

    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    const deleteLink = page.locator('a:has-text("删除")').first();
    if (await deleteLink.isVisible()) {
      await deleteLink.click();

      await expect(page.locator('.t-dialog__header:has-text("确认删除")')).toBeVisible({ timeout: 5000 });

      const visibleCancel = page.locator('.t-dialog__footer button:has-text("取消")');
      if (await visibleCancel.isVisible()) {
        await visibleCancel.click();
      } else {
        await page.keyboard.press('Escape');
      }
    }
  });

  // ========== 路由 & 侧边栏 ==========

  test('13. 侧边栏显示主数据菜单', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard/base');

    // 侧边栏应出现"主数据"菜单项
    const menu = page.locator('.t-menu__item:has-text("主数据"), .t-default-menu .t-menu-item:has-text("主数据")');
    await expect(menu.first()).toBeVisible({ timeout: 5000 });
  });

  test('14. 侧边栏主数据子菜单 - 物料管理/机台管理', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard/base');

    // 点击展开主数据菜单
    const masterMenu = page.locator('.t-menu__item:has-text("主数据"), .t-default-menu .t-menu-item:has-text("主数据")');
    await masterMenu.first().click();

    // 子菜单项
    await expect(page.locator('text=物料管理').first()).toBeVisible({ timeout: 3000 });
    await expect(page.locator('text=机台管理').first()).toBeVisible({ timeout: 3000 });
  });

  // ========== API 连通性 ==========

  test('15. 物料 API 列表接口连通', async ({ request }) => {
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' },
    });
    expect(loginRes.status()).toBe(200);
    const loginData = await loginRes.json();
    const token = loginData.token;

    const response = await request.get(`${API_BASE}/api/material/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('16. 机台 API 列表接口连通', async ({ request }) => {
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' },
    });
    expect(loginRes.status()).toBe(200);
    const loginData = await loginRes.json();
    const token = loginData.token;

    const response = await request.get(`${API_BASE}/api/equipment/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });
});
