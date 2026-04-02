/**
 * FEAT-039: 数据报表看板（3 Tab + ECharts 图表 + 明细表格）+ 路由 - E2E 测试
 */
import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';

test.describe('FEAT-039: 数据报表看板', () => {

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

  // ========== 1. 页面可访问 ==========
  test('1. 报表看板页面可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const pageContent = page.locator('.t-card--bordered').first();
    await expect(pageContent).toBeVisible({ timeout: 5000 });

    // 日期选择器可见
    const dateRangePicker = page.locator('.t-date-range-picker');
    await expect(dateRangePicker).toBeVisible({ timeout: 5000 });

    // Tab 栏可见
    const tabs = page.locator('.t-tabs');
    await expect(tabs).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') && !e.includes('Warning:')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  // ========== 2. 销售数据 Tab - 折线图 ==========
  test('2. 销售数据 Tab - 月度订单趋势折线图', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    // 默认显示销售 Tab
    const salesCard = page.locator('.t-card--bordered:has-text("月度订单趋势")');
    await expect(salesCard).toBeVisible({ timeout: 10000 });

    // ECharts 渲染的 div 存在
    const chartDiv = salesCard.locator('div[_echarts_instance_], div[class*="echarts"]').first();
    await expect(chartDiv).toBeVisible({ timeout: 5000 });
  });

  // ========== 3. 销售数据 Tab - 饼图 ==========
  test('3. 销售数据 Tab - 客户分布饼图', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const pieCard = page.locator('.t-card--bordered:has-text("客户分布")');
    await expect(pieCard).toBeVisible({ timeout: 10000 });
  });

  // ========== 4. 销售数据 Tab - 柱状图 ==========
  test('4. 销售数据 Tab - 接单金额柱状图', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const barCard = page.locator('.t-card--bordered:has-text("接单金额")');
    await expect(barCard).toBeVisible({ timeout: 10000 });
  });

  // ========== 5. 销售数据 Tab - 明细表格 ==========
  test('5. 销售数据 Tab - 明细表格', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    // 销售明细表格可见
    const table = page.locator('.t-table').first();
    await expect(table).toBeVisible({ timeout: 10000 });

    // 表头含关键列
    const headerCells = table.locator('.t-table__header th');
    const headerTexts = await headerCells.allTextContents();
    expect(headerTexts.some(t => t.includes('订单号'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('客户'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('金额'))).toBeTruthy();
  });

  // ========== 6. 生产数据 Tab - 折线图 ==========
  test('6. 生产数据 Tab - 投坯量趋势折线图', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    // 点击生产数据 Tab
    const productionTab = page.locator('.t-tabs__nav-item:has-text("生产数据")');
    await productionTab.click();
    await page.waitForLoadState('networkidle');

    const lineCard = page.locator('.t-card--bordered:has-text("投坯量趋势")');
    await expect(lineCard).toBeVisible({ timeout: 10000 });
  });

  // ========== 7. 生产数据 Tab - 饼图 ==========
  test('7. 生产数据 Tab - 排产完成率饼图', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const productionTab = page.locator('.t-tabs__nav-item:has-text("生产数据")');
    await productionTab.click();
    await page.waitForLoadState('networkidle');

    const pieCard = page.locator('.t-card--bordered:has-text("排产完成率")');
    await expect(pieCard).toBeVisible({ timeout: 10000 });
  });

  // ========== 8. 生产数据 Tab - 柱状图 ==========
  test('8. 生产数据 Tab - 一等品率柱状图', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const productionTab = page.locator('.t-tabs__nav-item:has-text("生产数据")');
    await productionTab.click();
    await page.waitForLoadState('networkidle');

    const barCard = page.locator('.t-card--bordered:has-text("一等品率")');
    await expect(barCard).toBeVisible({ timeout: 10000 });
  });

  // ========== 9. 生产数据 Tab - 明细表格 ==========
  test('9. 生产数据 Tab - 明细表格', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const productionTab = page.locator('.t-tabs__nav-item:has-text("生产数据")');
    await productionTab.click();
    await page.waitForLoadState('networkidle');

    // 表格可见
    const table = page.locator('.t-table').first();
    await expect(table).toBeVisible({ timeout: 10000 });

    const headerCells = table.locator('.t-table__header th');
    const headerTexts = await headerCells.allTextContents();
    expect(headerTexts.some(t => t.includes('订单号'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('颜色'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('完结状态'))).toBeTruthy();
  });

  // ========== 10. 染料消耗 Tab - TOP10 柱状图 ==========
  test('10. 染料消耗 Tab - TOP10 染料用量柱状图', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const consumptionTab = page.locator('.t-tabs__nav-item:has-text("染料消耗")');
    await consumptionTab.click();
    await page.waitForLoadState('networkidle');

    const barCard = page.locator('.t-card--bordered:has-text("TOP10")');
    await expect(barCard).toBeVisible({ timeout: 10000 });
  });

  // ========== 11. 染料消耗 Tab - 趋势折线图 ==========
  test('11. 染料消耗 Tab - 每日消耗趋势折线图', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const consumptionTab = page.locator('.t-tabs__nav-item:has-text("染料消耗")');
    await consumptionTab.click();
    await page.waitForLoadState('networkidle');

    const lineCard = page.locator('.t-card--bordered:has-text("每日消耗趋势")');
    await expect(lineCard).toBeVisible({ timeout: 10000 });
  });

  // ========== 12. 染料消耗 Tab - 明细表格 ==========
  test('12. 染料消耗 Tab - 明细表格', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const consumptionTab = page.locator('.t-tabs__nav-item:has-text("染料消耗")');
    await consumptionTab.click();
    await page.waitForLoadState('networkidle');

    const table = page.locator('.t-table').first();
    await expect(table).toBeVisible({ timeout: 10000 });

    const headerCells = table.locator('.t-table__header th');
    const headerTexts = await headerCells.allTextContents();
    expect(headerTexts.some(t => t.includes('物料'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('消耗量'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('小计'))).toBeTruthy();
  });

  // ========== 13. Tab 切换 ==========
  test('13. Tab 切换正常', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    // 验证 3 个 Tab 均存在
    const tabs = page.locator('.t-tabs__nav-item');
    const tabTexts = await tabs.allTextContents();
    expect(tabTexts.some(t => t.includes('销售数据'))).toBeTruthy();
    expect(tabTexts.some(t => t.includes('生产数据'))).toBeTruthy();
    expect(tabTexts.some(t => t.includes('染料消耗'))).toBeTruthy();

    // 切换到生产数据
    await page.locator('.t-tabs__nav-item:has-text("生产数据")').click();
    await page.waitForLoadState('networkidle');
    const prodCard = page.locator('.t-card--bordered:has-text("投坯量趋势")');
    await expect(prodCard).toBeVisible({ timeout: 10000 });

    // 切换到染料消耗
    await page.locator('.t-tabs__nav-item:has-text("染料消耗")').click();
    await page.waitForLoadState('networkidle');
    const consCard = page.locator('.t-card--bordered:has-text("TOP10")');
    await expect(consCard).toBeVisible({ timeout: 10000 });

    // 切回销售数据
    await page.locator('.t-tabs__nav-item:has-text("销售数据")').click();
    await page.waitForLoadState('networkidle');
    const salesCard = page.locator('.t-card--bordered:has-text("月度订单趋势")');
    await expect(salesCard).toBeVisible({ timeout: 10000 });
  });

  // ========== 14. 日期筛选 ==========
  test('14. 日期筛选控件可用', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const dateRangePicker = page.locator('.t-date-range-picker');
    await expect(dateRangePicker).toBeVisible({ timeout: 5000 });

    // 点击日期选择器打开面板
    await dateRangePicker.click();
    const datePanel = page.locator('.t-popup:visible, .t-date-range-picker__panel, .t-date-picker');
    await expect(datePanel.first()).toBeVisible({ timeout: 5000 });
  });

  // ========== 15. 图表 resize ==========
  test('15. 窗口 resize 时图表自适应', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    // 等待图表渲染
    const salesCard = page.locator('.t-card--bordered:has-text("月度订单趋势")');
    await expect(salesCard).toBeVisible({ timeout: 10000 });

    // resize 窗口
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(500);

    // 图表容器仍然可见
    const chartContainer = salesCard.locator('div').first();
    await expect(chartContainer).toBeVisible();

    // 恢复大小
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  // ========== 16. 染料消耗 Tab - 行点击成本构成弹窗 ==========
  test('16. 染料消耗 Tab - 点击行展开成本构成弹窗', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    const consumptionTab = page.locator('.t-tabs__nav-item:has-text("染料消耗")');
    await consumptionTab.click();
    await page.waitForLoadState('networkidle');

    // 等待表格数据加载
    const table = page.locator('.t-table').first();
    await expect(table).toBeVisible({ timeout: 10000 });

    // 如果有数据行，点击第一行触发成本构成弹窗
    const rows = table.locator('.t-table__body tr');
    const rowCount = await rows.count();
    if (rowCount > 0) {
      await rows.first().click();
      // 验证弹窗出现
      const dialog = page.locator('.t-dialog:has-text("成本构成")');
      await expect(dialog).toBeVisible({ timeout: 5000 });
      // 弹窗内应有饼图或表格
      const dialogContent = dialog.locator('.t-table, div[_echarts_instance_], div[class*="echarts"]');
      await expect(dialogContent.first()).toBeVisible({ timeout: 5000 });
    }
  });
});
