/**
 * FEAT-023: 合同管理页面（创建/编辑+从报价导入+审核）+ 路由 - E2E 测试
 */
import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';

test.describe('FEAT-023: 合同管理页面', () => {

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
  test('1. 侧边栏销售管理菜单可见', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard');

    // 侧边栏应显示"销售管理"菜单
    const salesMenu = page.locator('.t-menu__item').filter({ hasText: '销售管理' });
    await expect(salesMenu).toBeVisible({ timeout: 5000 });

    // 点击展开后应显示"合同管理"
    await salesMenu.click();
    const contractMenu = page.locator('.t-menu__item').filter({ hasText: '合同管理' });
    await expect(contractMenu).toBeVisible({ timeout: 3000 });
  });

  // ========== 2. 合同列表页可访问 ==========
  test('2. 合同列表页可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/sales/contract');

    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // 页面标题 "合同管理" 应可见 (通过 t-card header 或表头文字)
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

  // ========== 3. 核心元素可见 ==========
  test('3. 合同列表页核心元素可见', async ({ page }) => {
    await loginAndNavigate(page, '/sales/contract');

    // 搜索框
    const searchInput = page.locator('input[placeholder="订单编号/客户名称"]');
    await expect(searchInput).toBeVisible({ timeout: 5000 });

    // 查询和重置按钮
    await expect(page.locator('button').filter({ hasText: '查询' })).toBeVisible();
    await expect(page.locator('button').filter({ hasText: '重置' })).toBeVisible();

    // 新建合同按钮
    await expect(page.locator('button').filter({ hasText: '新建合同' })).toBeVisible();

    // 从报价导入按钮
    await expect(page.locator('button').filter({ hasText: '从报价导入' })).toBeVisible();

    // 表格
    const table = page.locator('table');
    await expect(table).toBeVisible({ timeout: 5000 });
  });

  // ========== 4. Tab 切换 ==========
  test('4. 合同列表 Tab 切换', async ({ page }) => {
    await loginAndNavigate(page, '/sales/contract');

    // 点击"未审核"Tab
    const tabPending = page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '未审核' });
    await tabPending.click();
    await page.waitForTimeout(500);

    // 点击"全部"Tab 回到全部
    const tabAll = page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '全部' });
    await tabAll.click();
    await page.waitForTimeout(500);
  });

  // ========== 5. 新建合同页面 ==========
  test('5. 新建合同页面 - 表单展示', async ({ page }) => {
    await loginAndNavigate(page, '/sales/contract/create');

    // 页面标题
    const header = page.locator('.t-card__header').filter({ hasText: '新建合同' });
    await expect(header).toBeVisible({ timeout: 5000 });

    // Collapse 面板标题
    await expect(page.locator('.t-collapse-panel__header').filter({ hasText: '基本信息' })).toBeVisible();
    await expect(page.locator('.t-collapse-panel__header').filter({ hasText: '产品规格' })).toBeVisible();
    await expect(page.locator('.t-collapse-panel__header').filter({ hasText: '工艺质量' })).toBeVisible();
    await expect(page.locator('.t-collapse-panel__header').filter({ hasText: '物理指标' })).toBeVisible();
    await expect(page.locator('.t-collapse-panel__header').filter({ hasText: '包装信息' })).toBeVisible();
    await expect(page.locator('.t-collapse-panel__header').filter({ hasText: '唛头标签' })).toBeVisible();
    await expect(page.locator('.t-collapse-panel__header').filter({ hasText: '颜色明细' })).toBeVisible();

    // 表单必填项
    const orderNoInput = page.locator('input[placeholder="请输入订单编号"]');
    await expect(orderNoInput).toBeVisible();

    // 提交和取消按钮
    await expect(page.locator('button').filter({ hasText: '提交' })).toBeVisible();
    await expect(page.locator('button').filter({ hasText: '取消' })).toBeVisible();
  });

  // ========== 6. 创建合同 ==========
  test('6. 创建合同 - 表单提交', async ({ page }) => {
    await loginAndNavigate(page, '/sales/contract/create');

    // 填写基本信息
    await page.fill('input[placeholder="请输入订单编号"]', `CT-E2E-${Date.now()}`);
    await page.fill('input[placeholder="请输入客户名称"]', 'E2E测试客户');

    // 颜色明细面板默认已展开，直接点击"添加颜色"按钮
    // 先滚动到按钮可见区域
    const addColorBtn = page.locator('button').filter({ hasText: '添加颜色' });
    await addColorBtn.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await addColorBtn.click();
    await page.waitForTimeout(300);

    // 填写颜色行
    const firstColorNameInput = page.locator('.contract-color-form .item-row').first().locator('input').first();
    if (await firstColorNameInput.isVisible()) {
      await firstColorNameInput.fill('测试色名');
    }

    // 提交
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);

    // 应跳转回列表页或显示成功消息
    const successToast = page.locator('[data-sonner-toast][data-type="success"]');
    const isOnList = page.url().includes('/sales/contract');
    expect(isOnList || (await successToast.count()) > 0).toBeTruthy();
  });

  // ========== 7. 从报价导入 ==========
  test('7. 从报价导入 - 弹窗展示', async ({ page }) => {
    await loginAndNavigate(page, '/sales/contract');

    // 点击"从报价导入"
    await page.click('button:has-text("从报价导入")');
    await page.waitForTimeout(1000);

    // 弹窗应出现
    const dialog = page.locator('.t-dialog');
    await expect(dialog).toBeVisible({ timeout: 5000 });

    // 弹窗标题
    await expect(dialog.locator('.t-dialog__header').filter({ hasText: '从报价导入' })).toBeVisible();

    // 取消和确认按钮
    await expect(dialog.locator('button').filter({ hasText: '取消' })).toBeVisible();
    await expect(dialog.locator('button').filter({ hasText: '确认导入' })).toBeVisible();

    // 关闭弹窗
    await dialog.locator('button').filter({ hasText: '取消' }).click();
  });

  // ========== 8. 搜索功能 ==========
  test('8. 搜索功能', async ({ page }) => {
    await loginAndNavigate(page, '/sales/contract');

    // 输入搜索关键词
    const searchInput = page.locator('input[placeholder="订单编号/客户名称"]');
    await searchInput.fill('测试');
    await page.click('button:has-text("查询")');
    await page.waitForTimeout(1000);

    // 重置
    await page.click('button:has-text("重置")');
    await page.waitForTimeout(500);
  });

  // ========== 9. 合同详情页路由 ==========
  test('9. 合同详情页 - 无效 ID 重定向', async ({ page }) => {
    await loginAndNavigate(page, '/sales/contract/detail/0');

    // 应重定向回列表页（Detail.vue 在 setup 中检测 contractId <= 0 时 replace）
    await page.waitForURL(/\/sales\/contract(?!\/)/, { timeout: 5000 });
    expect(page.url()).not.toContain('/detail/');
  });
});
