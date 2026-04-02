/**
 * FEAT-030: 处方管理页面（列表+创建+详情+工艺执行单）- E2E 测试
 */
import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';

test.describe('FEAT-030: 处方管理页面', () => {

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

  // ========== 1. 侧边栏菜单 ==========
  test('1. 侧边栏生产管理菜单可见', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard');

    const productionMenu = page.locator('.t-menu__item').filter({ hasText: '生产管理' });
    await expect(productionMenu).toBeVisible({ timeout: 5000 });

    await productionMenu.click();
    const formulaMenu = page.locator('.t-menu__item').filter({ hasText: '处方管理' });
    await expect(formulaMenu).toBeVisible({ timeout: 3000 });
  });

  // ========== 2. 处方列表页可访问 ==========
  test('2. 处方列表页可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/production/formula');

    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const pageContent = page.locator('.t-card');
    await expect(pageContent).toBeVisible({ timeout: 5000 });

    // Tab 栏应包含状态标签
    const tabAll = page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '全部' });
    await expect(tabAll).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') && !e.includes('Warning:')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  // ========== 3. 处方列表页核心元素可见 ==========
  test('3. 处方列表页核心元素可见', async ({ page }) => {
    await loginAndNavigate(page, '/production/formula');

    // 搜索框
    const searchInput = page.locator('input[placeholder="订单号/客户/色名"]');
    await expect(searchInput).toBeVisible({ timeout: 5000 });

    // 查询和重置按钮
    await expect(page.locator('button').filter({ hasText: '查询' })).toBeVisible();
    await expect(page.locator('button').filter({ hasText: '重置' })).toBeVisible();

    // 新建处方按钮
    await expect(page.locator('button').filter({ hasText: '新建处方' })).toBeVisible();

    // 表格
    const table = page.locator('table');
    await expect(table).toBeVisible({ timeout: 5000 });
  });

  // ========== 4. Tab 切换 ==========
  test('4. 处方列表 Tab 切换', async ({ page }) => {
    await loginAndNavigate(page, '/production/formula');

    const tabIncomplete = page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '未完成' });
    await tabIncomplete.click();
    await page.waitForTimeout(500);

    const tabComplete = page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '已完成' });
    await tabComplete.click();
    await page.waitForTimeout(500);

    const tabUsed = page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '已使用' });
    await tabUsed.click();
    await page.waitForTimeout(500);

    const tabAll = page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '全部' });
    await tabAll.click();
    await page.waitForTimeout(500);
  });

  // ========== 5. 新建处方页面 ==========
  test('5. 新建处方页面 - 表单展示', async ({ page }) => {
    await loginAndNavigate(page, '/production/formula/create');

    // 页面标题
    const header = page.locator('.t-card__header').filter({ hasText: '新建处方' });
    await expect(header).toBeVisible({ timeout: 5000 });

    // 色位信息卡片
    await expect(page.locator('.t-card__title').filter({ hasText: '色位信息' })).toBeVisible();

    // 处方参数卡片
    await expect(page.locator('.t-card__title').filter({ hasText: '处方参数' })).toBeVisible();

    // 工艺参数卡片
    await expect(page.locator('.t-card__title').filter({ hasText: '工艺参数' })).toBeVisible();

    // 染料明细卡片
    await expect(page.locator('.t-card__title').filter({ hasText: '染料明细' })).toBeVisible();

    // 化助料明细卡片
    await expect(page.locator('.t-card__title').filter({ hasText: '化助料明细' })).toBeVisible();

    // 选择色位按钮
    await expect(page.locator('button').filter({ hasText: '选择合同色位' })).toBeVisible();

    // 处方类型选择器
    const typeSelect = page.locator('.t-form__item').filter({ hasText: '处方类型' });
    await expect(typeSelect).toBeVisible();

    // 提交和取消按钮
    await expect(page.locator('button[type="submit"]')).toBeVisible();
    await expect(page.locator('button').filter({ hasText: '取消' })).toBeVisible();
  });

  // ========== 6. 搜索功能 ==========
  test('6. 搜索功能', async ({ page }) => {
    await loginAndNavigate(page, '/production/formula');

    const searchInput = page.locator('input[placeholder="订单号/客户/色名"]');
    await searchInput.fill('测试');
    await page.click('button:has-text("查询")');
    await page.waitForTimeout(1000);

    // 重置
    await page.click('button:has-text("重置")');
    await page.waitForTimeout(500);
  });

  // ========== 7. 处方详情页 - 无效 ID 重定向 ==========
  test('7. 处方详情页 - 无效 ID 重定向', async ({ page }) => {
    await loginAndNavigate(page, '/production/formula/detail/0');

    // 应重定向回列表页
    await page.waitForURL(/\/production\/formula(?!\/)/, { timeout: 5000 });
    expect(page.url()).not.toContain('/detail/');
  });
});
