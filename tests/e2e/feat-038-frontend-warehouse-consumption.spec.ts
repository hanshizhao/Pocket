/**
 * FEAT-038: 质检入库页 + 消耗统计页 + API 封装 - E2E 测试
 */
import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';

test.describe('FEAT-038: 质检入库页 + 消耗统计页', () => {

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

  // ========== 1. 侧边栏质量成本菜单 ==========
  test('1. 侧边栏质量成本菜单可见', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard');

    const qualityMenu = page.locator('.t-menu__item').filter({ hasText: '质量成本' });
    await expect(qualityMenu).toBeVisible({ timeout: 5000 });

    await qualityMenu.click();
    const warehouseMenu = page.locator('.t-menu__item').filter({ hasText: '质检入库' });
    await expect(warehouseMenu).toBeVisible({ timeout: 3000 });

    const consumptionMenu = page.locator('.t-menu__item').filter({ hasText: '消耗统计' });
    await expect(consumptionMenu).toBeVisible({ timeout: 3000 });
  });

  // ========== 2. 质检入库页可访问 ==========
  test('2. 质检入库页可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/quality/warehouse');

    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const pageContent = page.locator('.t-card');
    await expect(pageContent).toBeVisible({ timeout: 5000 });

    // 选择合同色位按钮可见
    const selectBtn = page.locator('button:has-text("选择合同色位")');
    await expect(selectBtn).toBeVisible({ timeout: 5000 });

    // 日期筛选可见
    const dateRangePicker = page.locator('.t-date-range-picker');
    await expect(dateRangePicker).toBeVisible({ timeout: 5000 });

    // 质检入库按钮可见
    const createBtn = page.locator('button:has-text("质检入库")');
    await expect(createBtn).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') && !e.includes('Warning:')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  // ========== 3. 质检入库页 - 入库记录列表显示 ==========
  test('3. 质检入库页 - 表格和表单渲染', async ({ page }) => {
    await loginAndNavigate(page, '/quality/warehouse');

    // 表格可见
    const table = page.locator('.t-table').first();
    await expect(table).toBeVisible({ timeout: 5000 });

    // 表头包含关键列
    const headerCells = table.locator('.t-table__header th');
    const headerTexts = await headerCells.allTextContents();
    expect(headerTexts.some(t => t.includes('订单号'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('色位'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('一等品量'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('卷数'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('操作'))).toBeTruthy();
  });

  // ========== 4. 质检入库页 - 合同色位选择弹窗 ==========
  test('4. 质检入库页 - 合同色位选择弹窗', async ({ page }) => {
    await loginAndNavigate(page, '/quality/warehouse');

    await page.click('button:has-text("选择合同色位")');

    // 弹窗可见
    const dialog = page.locator('.t-dialog:has-text("选择合同色位")');
    await expect(dialog).toBeVisible({ timeout: 5000 });

    // 合同表格可见
    const contractTable = dialog.locator('.t-table');
    await expect(contractTable).toBeVisible({ timeout: 5000 });

    // 表头含订单号和色位列
    const headerCells = dialog.locator('.t-table__header th');
    const headerTexts = await headerCells.allTextContents();
    expect(headerTexts.some(t => t.includes('订单号'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('色位'))).toBeTruthy();
  });

  // ========== 5. 质检入库页 - 入库表单弹窗 ==========
  test('5. 质检入库页 - 入库表单弹窗（需先选择色位）', async ({ page }) => {
    await loginAndNavigate(page, '/quality/warehouse');

    // 点击质检入库（未选择色位，应提示）
    await page.click('button:has-text("质检入库")');

    // 应显示警告提示
    const warningMsg = page.locator('.t-message:has-text("请先选择合同色位")');
    await expect(warningMsg).toBeVisible({ timeout: 3000 });
  });

  // ========== 6. 消耗统计页可访问 ==========
  test('6. 消耗统计页可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/quality/consumption');

    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const pageContent = page.locator('.t-card');
    await expect(pageContent).toBeVisible({ timeout: 5000 });

    // 选择合同色位按钮可见
    const selectBtn = page.locator('button:has-text("选择合同色位")');
    await expect(selectBtn).toBeVisible({ timeout: 5000 });

    // 添加消耗按钮可见（但可能禁用状态）
    const addBtn = page.locator('button:has-text("添加消耗")');
    await expect(addBtn).toBeVisible({ timeout: 5000 });

    // 重新核算按钮可见
    const recalcBtn = page.locator('button:has-text("重新核算")');
    await expect(recalcBtn).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') && !e.includes('Warning:')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  // ========== 7. 消耗统计页 - 表格渲染 ==========
  test('7. 消耗统计页 - 表格渲染', async ({ page }) => {
    await loginAndNavigate(page, '/quality/consumption');

    // 表格可见
    const table = page.locator('.t-table').first();
    await expect(table).toBeVisible({ timeout: 5000 });

    // 表头包含关键列
    const headerCells = table.locator('.t-table__header th');
    const headerTexts = await headerCells.allTextContents();
    expect(headerTexts.some(t => t.includes('物料名称'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('消耗量'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('单价'))).toBeTruthy();
    expect(headerTexts.some(t => t.includes('操作'))).toBeTruthy();
  });
});
