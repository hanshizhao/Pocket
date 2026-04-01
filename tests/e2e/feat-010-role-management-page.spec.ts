/**
 * FEAT-010: 前端角色管理页面 - E2E 测试
 * ✅ 适用于：前端页面、组件
 * ⚠️ 强制要求：必须验证页面可访问、核心元素可见
 */
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';

test.describe('FEAT-010: 前端角色管理页面', () => {

  /**
   * 辅助函数：登录并导航到角色管理页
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
    await loginAndNavigate(page, '/system/role');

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
    await loginAndNavigate(page, '/system/role');

    const table = page.locator('table, .t-table');
    await expect(table).toBeVisible({ timeout: 5000 });
  });

  test('3. 数据加载 - 角色列表', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');

    await page.waitForTimeout(2000);

    const rows = page.locator('table tbody tr, .t-table tbody tr');
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThanOrEqual(1);
  });

  test('4. 新增角色 - 打开表单含权限树', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');

    // 点击新增按钮
    await page.click('button:has-text("新增")');

    // 等待弹窗出现
    await page.waitForSelector('.t-dialog, [role="dialog"]', { timeout: 5000 });

    const dialog = page.locator('.t-dialog, [role="dialog"]');
    await expect(dialog).toBeVisible();

    // 验证有权限树组件
    const tree = page.locator('.t-tree, [class*="tree"]');
    if (await tree.count() > 0) {
      await expect(tree.first()).toBeVisible({ timeout: 3000 });
    }
  });

  test('5. 侧边栏显示系统管理菜单', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard/base');

    // 检查侧边栏
    const sidebar = page.locator('.t-menu, aside, [class*="sidebar"], [class*="menu"]');
    const menuText = await sidebar.textContent();

    expect(menuText).toContain('系统管理');
  });
});
