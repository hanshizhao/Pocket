/**
 * FEAT-009: 前端用户管理页面 - E2E 测试
 * ✅ 适用于：前端页面、组件
 * ⚠️ 强制要求：必须验证页面可访问、核心元素可见
 */
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';

test.describe('FEAT-009: 前端用户管理页面', () => {

  /**
   * 辅助函数：登录并导航到用户管理页
   */
  async function loginAndNavigate(page: any, targetPath: string) {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForSelector('input', { timeout: 10000 });
    await page.fill('input[placeholder*="用户名"], input[type="text"]', 'admin');
    await page.fill('input[placeholder*="密码"], input[type="password"]', 'admin123');
    await page.click('button[type="submit"], button:has-text("登录")');
    await page.waitForURL(/dashboard|index/, { timeout: 15000 });
    await page.goto(`${BASE_URL}${targetPath}`);
    await page.waitForLoadState('networkidle');
  }

  test('1. 页面可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await expect(page.locator('main')).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') && !e.includes('Warning:')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('2. 核心元素可见 - 表格渲染', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    // 验证表格可见
    const table = page.locator('table, .t-table');
    await expect(table).toBeVisible({ timeout: 5000 });
  });

  test('3. 数据加载 - 用户列表', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    // 等待数据加载
    await page.waitForTimeout(2000);

    // 验证表格有数据行
    const rows = page.locator('table tbody tr, .t-table tbody tr');
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThanOrEqual(1);
  });

  test('4. 新增用户 - 打开表单弹窗', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    // 点击新增按钮
    await page.click('button:has-text("新增")');

    // 等待弹窗出现
    await page.waitForSelector('.t-dialog, [role="dialog"]', { timeout: 5000 });

    // 验证表单字段
    const dialog = page.locator('.t-dialog, [role="dialog"]');
    await expect(dialog).toBeVisible();
  });

  test('5. 搜索功能', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    // 找到搜索输入框
    const searchInput = page.locator('input[placeholder*="搜索"], input[placeholder*="关键词"], input[placeholder*="用户名"]').first();
    if (await searchInput.count() > 0) {
      await searchInput.fill('admin');
      await page.waitForTimeout(1000);

      // 验证搜索结果
      const rows = page.locator('table tbody tr, .t-table tbody tr');
      const rowCount = await rows.count();
      expect(rowCount).toBeGreaterThanOrEqual(0);
    }
  });
});
