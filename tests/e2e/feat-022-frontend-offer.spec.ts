/**
 * FEAT-022: 前端 — 报价管理页面（列表+创建+详情审批）- E2E 测试
 */
import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://127.0.0.1:5000';

test.describe('FEAT-022: 报价管理页面', () => {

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

  async function getAdminToken(request: any): Promise<string> {
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' },
    });
    expect(loginRes.status()).toBe(200);
    const loginData = await loginRes.json();
    return loginData.token;
  }

  // ========== 报价列表页 ==========

  test('1. 报价列表页可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/sales/offer');

    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await expect(page.locator('.t-card')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.t-tabs')).toBeVisible({ timeout: 5000 });

    const criticalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('Warning:'),
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('2. 报价列表页 - 核心元素可见', async ({ page }) => {
    await loginAndNavigate(page, '/sales/offer');

    // Tab 切换
    await expect(page.locator('.t-tabs')).toBeVisible({ timeout: 5000 });
    // 搜索栏
    await expect(page.locator('input[placeholder="订单编号/客户名称"]')).toBeVisible();
    // 新建报价按钮
    await expect(page.locator('button:has-text("新建报价")')).toBeVisible();
    // 表格
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
  });

  test('3. 报价列表页 - Tab 切换', async ({ page }) => {
    await loginAndNavigate(page, '/sales/offer');

    // 切换到"待化验室报价" tab (status=0)
    await page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '待化验室报价' }).first().click();
    await page.waitForLoadState('networkidle');

    // 切换到"已完成" tab (status=5)
    await page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '已完成' }).first().click();
    await page.waitForLoadState('networkidle');

    // 切换回"全部"
    await page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '全部' }).first().click();
    await page.waitForLoadState('networkidle');
  });

  test('4. 报价搜索 - 关键词搜索', async ({ page }) => {
    await loginAndNavigate(page, '/sales/offer');

    // 输入搜索关键词
    await page.fill('input[placeholder="订单编号/客户名称"]', '测试');
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    // 表格仍然可见
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
  });

  // ========== 报价创建页 ==========

  test('5. 报价创建页 - 页面可访问', async ({ page }) => {
    await loginAndNavigate(page, '/sales/offer/create');

    await expect(page.locator('.t-card')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.t-card__header').getByText('新建报价')).toBeVisible();
  });

  test('6. 报价创建页 - 表单元素可见', async ({ page }) => {
    await loginAndNavigate(page, '/sales/offer/create');

    // 表单字段
    await expect(page.locator('input[placeholder="请输入订单编号"]')).toBeVisible();
    await expect(page.locator('input[placeholder="请输入客户名称"]')).toBeVisible();
    await expect(page.locator('input[placeholder="请输入幅宽"]')).toBeVisible();
    await expect(page.locator('input[placeholder="请输入对色光源"]')).toBeVisible();
    // 添加颜色按钮 — 使用 getByText 直接搜索（绕过 scoped class 问题）
    await expect(page.getByText('添加颜色', { exact: true })).toBeVisible({ timeout: 5000 });
    // 提交按钮
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('7. 报价创建 - 添加颜色明细并提交', async ({ page }) => {
    await loginAndNavigate(page, '/sales/offer/create');

    // 填写基本信息
    await page.fill('input[placeholder="请输入订单编号"]', `OFFER-E2E-${Date.now()}`);
    await page.fill('input[placeholder="请输入客户名称"]', 'E2E测试客户');
    await page.fill('input[placeholder="请输入幅宽"]', '150cm');
    await page.fill('input[placeholder="请输入对色光源"]', 'D65');

    // 添加颜色行
    await page.getByText('添加颜色', { exact: true }).click();
    await page.waitForTimeout(500);

    // 填写颜色明细（第一个颜色行的输入）
    const colorInputs = page.locator('.item-row input.t-input');
    if (await colorInputs.count() > 0) {
      await colorInputs.nth(0).fill('红色');
      if (await colorInputs.count() > 1) {
        await colorInputs.nth(1).fill('AATCC');
      }
      if (await colorInputs.count() > 2) {
        await colorInputs.nth(2).fill('1000米');
      }
    }

    // 提交
    await page.click('button[type="submit"]');

    // 等待成功提示或页面跳转
    await page.waitForURL(/\/sales\/offer/, { timeout: 15000 });
  });

  // ========== 报价详情页 ==========

  test('8. 报价详情页 - 从列表页进入', async ({ page }) => {
    await loginAndNavigate(page, '/sales/offer');

    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    const detailLink = page.locator('a:has-text("查看详情")').first();
    if (await detailLink.isVisible()) {
      await detailLink.click();
      await page.waitForLoadState('networkidle');

      // 详情页应显示状态标签
      await expect(page.locator('.t-tag').first()).toBeVisible({ timeout: 5000 });
      // 基本信息卡片
      await expect(page.locator('text=基本信息')).toBeVisible();
      // 颜色明细卡片
      await expect(page.locator('text=颜色明细')).toBeVisible();
      // 审批操作卡片
      await expect(page.locator('text=审批操作')).toBeVisible();
    }
  });

  test('9. 报价详情页 - 审批按钮根据状态显示', async ({ page }) => {
    await loginAndNavigate(page, '/sales/offer');

    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    const detailLink = page.locator('a:has-text("查看详情")').first();
    if (await detailLink.isVisible()) {
      await detailLink.click();
      await page.waitForLoadState('networkidle');

      // 检查审批操作区域的按钮（根据状态，至少应有一个操作按钮或"已完成"标签）
      const approvalArea = page.locator('.t-card:has-text("审批操作")');
      if (await approvalArea.isVisible()) {
        // 有按钮或已完成标签
        const hasButtons = await page.locator('.t-card:has-text("审批操作") button').count();
        const hasCompleted = await page.locator('.t-tag:has-text("报价已完成")').count();
        expect(hasButtons + hasCompleted).toBeGreaterThanOrEqual(1);
      }
    }
  });

  // ========== API 连通性 ==========

  test('10. 报价 API 列表接口连通', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/offer/list?pageNumber=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  test('11. 报价 API 创建接口连通', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.post(`${API_BASE}/api/offer/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: `E2E-TEST-${Date.now()}`,
        customerName: 'E2E测试客户',
        breadth: '150cm',
        lightSource: 'D65',
        remark: 'E2E自动测试',
        items: [
          { colorName: '红色', colorSpec: 'AATCC', colorQuantity: '1000米', colorExample: '样卡A' },
        ],
      },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(typeof result.data).toBe('number');
  });

  // ========== 侧边栏路由 ==========

  test('12. 侧边栏显示销售管理菜单', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard/base');

    // 展开销售管理菜单
    const salesMenu = page.locator('.t-menu__item:has-text("销售管理"), .t-default-menu .t-menu-item:has-text("销售管理")');
    await salesMenu.first().click();

    // 子菜单中应包含"报价管理"
    await expect(page.locator('text=报价管理').first()).toBeVisible({ timeout: 5000 });
  });
});
