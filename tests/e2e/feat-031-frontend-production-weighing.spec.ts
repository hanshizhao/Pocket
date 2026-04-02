/**
 * FEAT-031: 生产计划+称料管理+助剂称量前端页面 - E2E 测试
 */
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';

test.describe('FEAT-031: 生产计划+称料管理+助剂称量前端页面', () => {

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

  // ========== 1. 侧边栏菜单 ==========

  test('1. 侧边栏显示生产管理菜单', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard');
    await page.waitForLoadState('networkidle');

    // 侧边栏应该有生产管理菜单
    const menuItems = page.locator('.t-menu__item, [class*="menu-item"], .t-menu-item');
    const menuTexts = await menuItems.allTextContents();
    const hasProduction = menuTexts.some(t => t.includes('生产管理'));
    expect(hasProduction).toBeTruthy();
  });

  // ========== 2. 生产计划页面 ==========

  test('2. 生产计划页面可访问', async ({ page }) => {
    await loginAndNavigate(page, '/production/plan');

    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await expect(page.locator('main').first()).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') && !e.includes('Warning:')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('3. 生产计划页面核心元素', async ({ page }) => {
    await loginAndNavigate(page, '/production/plan');

    // 应该有"未排产颜色"卡片
    const unscheduledCard = page.locator('.t-card').filter({ hasText: '未排产颜色' }).first();
    await expect(unscheduledCard).toBeVisible({ timeout: 5000 });

    // 应该有"已选计划"卡片
    const selectedCard = page.locator('.t-card').filter({ hasText: '已选计划' }).first();
    await expect(selectedCard).toBeVisible({ timeout: 5000 });

    // 应该有"排产记录"卡片
    const planRecordCard = page.locator('.t-card').filter({ hasText: '排产记录' }).first();
    await expect(planRecordCard).toBeVisible({ timeout: 5000 });

    // 应该有日期选择器
    const datePicker = page.locator('.t-date-picker');
    expect(await datePicker.count()).toBeGreaterThanOrEqual(1);

    // 应该有批量排产按钮
    const submitBtn = page.locator('button').filter({ hasText: '批量排产' });
    await expect(submitBtn).toBeVisible({ timeout: 3000 });
  });

  // ========== 4. 称料记录列表页 ==========

  test('4. 称料记录列表页可访问', async ({ page }) => {
    await loginAndNavigate(page, '/production/weighing');

    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await expect(page.locator('main').first()).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') && !e.includes('Warning:')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('5. 称料详情页路由可访问', async ({ page }) => {
    await loginAndNavigate(page, '/production/weighing/detail/1');
    await page.waitForLoadState('networkidle');

    // 页面应该加载（可能有错误提示但不崩溃）
    const mainContent = page.locator('main').first();
    await expect(mainContent).toBeVisible({ timeout: 5000 });
  });

  // ========== 5. 助剂称量页面 ==========

  test('6. 助剂称量页面可访问', async ({ page }) => {
    await loginAndNavigate(page, '/production/weighing-task');

    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await expect(page.locator('main').first()).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') && !e.includes('Warning:')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('7. 助剂称量页面核心元素 - 槽位输入', async ({ page }) => {
    await loginAndNavigate(page, '/production/weighing-task');

    // 应该有6个槽位输入
    const binLabels = page.locator('text=槽位');
    expect(await binLabels.count()).toBeGreaterThanOrEqual(6);

    // 应该有"选择颜色"按钮
    const colorBtn = page.locator('button').filter({ hasText: '选择颜色' });
    await expect(colorBtn).toBeVisible({ timeout: 3000 });

    // 应该有"保存"按钮
    const saveBtn = page.locator('button').filter({ hasText: '保存' });
    await expect(saveBtn).toBeVisible({ timeout: 3000 });

    // 应该有"最近工单"卡片
    const recentCard = page.locator('.t-card').filter({ hasText: '最近工单' }).first();
    await expect(recentCard).toBeVisible({ timeout: 5000 });
  });
});
