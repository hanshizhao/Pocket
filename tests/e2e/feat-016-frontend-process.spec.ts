/**
 * FEAT-016: 前端 — 工艺管理页面（Tab 切换：工艺节点 + 工艺路线）- E2E 测试
 */
import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://127.0.0.1:5000';

test.describe('FEAT-016: 工艺管理页面', () => {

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

  // ========== 工艺节点 Tab ==========

  test('1. 工艺管理页面可访问 - 无报错加载', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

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

  test('2. 工艺节点 Tab - 核心元素可见', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 默认显示工艺节点 Tab 内容
    // 搜索栏
    await expect(page.locator('input[placeholder="编码/名称"]')).toBeVisible({ timeout: 5000 });
    // 新增按钮
    await expect(page.locator('button:has-text("新增节点")')).toBeVisible();
    // 表格
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
  });

  test('3. 工艺节点新增 - 表单弹窗和提交', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 点击新增节点
    await page.click('button:has-text("新增节点")');

    // 弹窗出现
    await expect(page.locator('.t-dialog__header:has-text("新增工艺节点")')).toBeVisible({ timeout: 5000 });

    // 填写表单
    await page.fill('input[placeholder="请输入节点编码"]', 'PN-E2E-001');
    await page.fill('input[placeholder="请输入节点名称"]', 'E2E测试节点');

    // 提交
    await page.click('.t-dialog button[type="submit"]');

    // 成功提示
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('4. 工艺节点编辑 - 表单弹窗回填', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    const editLink = page.locator('a:has-text("编辑")').first();
    if (await editLink.isVisible()) {
      await editLink.click();

      await expect(page.locator('.t-dialog__header:has-text("编辑工艺节点")')).toBeVisible({ timeout: 5000 });

      // 表单应已回填（编码字段不为空）
      const codeInput = page.locator('.t-dialog input[placeholder="请输入节点编码"]');
      await expect(codeInput).not.toBeEmpty();
    }
  });

  test('5. 工艺节点删除 - 确认弹窗', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    const deleteLink = page.locator('a:has-text("删除")').first();
    if (await deleteLink.isVisible()) {
      await deleteLink.click();

      await expect(page.locator('.t-dialog__header:has-text("确认删除")').first()).toBeVisible({ timeout: 5000 });

      // 取消删除
      const visibleCancel = page.locator('.t-dialog__footer button:has-text("取消")').first();
      if (await visibleCancel.isVisible()) {
        await visibleCancel.click();
      } else {
        await page.keyboard.press('Escape');
      }
    }
  });

  // ========== 工艺路线 Tab ==========

  test('6. 工艺路线 Tab - 切换并显示核心元素', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 点击工艺路线 tab（TDesign 渲染为普通 div，使用文本定位）
    await page.getByText('工艺路线', { exact: true }).click();
    await page.waitForLoadState('networkidle');

    // 搜索栏
    await expect(page.locator('button:has-text("新增路线")')).toBeVisible({ timeout: 5000 });
    // 表格
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
  });

  test('7. 工艺路线新增 - 表单弹窗和节点选择', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 切换到路线 tab
    await page.getByText('工艺路线', { exact: true }).click();
    await page.waitForLoadState('networkidle');

    // 点击新增路线
    await page.click('button:has-text("新增路线")');

    // 弹窗出现
    await expect(page.locator('.t-dialog__header:has-text("新增工艺路线")')).toBeVisible({ timeout: 5000 });

    // 填写表单
    await page.fill('input[placeholder="请输入路线编码"]', 'PG-E2E-001');
    await page.fill('input[placeholder="请输入路线名称"]', 'E2E测试路线');

    // 提交（多个 dialog 存在，按标题定位可见弹窗内的按钮）
    const groupDialog = page.locator('.t-dialog').filter({ hasText: '新增工艺路线' });
    await groupDialog.locator('button[type="submit"]').click();

    // 成功提示
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('8. 工艺路线编辑 - 表单弹窗回填', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 切换到路线 tab
    await page.getByText('工艺路线', { exact: true }).click();
    await page.waitForLoadState('networkidle');

    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    const editLink = page.locator('a:has-text("编辑")').first();
    if (await editLink.isVisible()) {
      await editLink.click();

      await expect(page.locator('.t-dialog__header:has-text("编辑工艺路线")')).toBeVisible({ timeout: 5000 });

      const codeInput = page.locator('.t-dialog input[placeholder="请输入路线编码"]');
      await expect(codeInput).not.toBeEmpty();
    }
  });

  test('9. 工艺路线删除 - 确认弹窗', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 切换到路线 tab
    await page.getByText('工艺路线', { exact: true }).click();
    await page.waitForLoadState('networkidle');

    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    const deleteLink = page.locator('a:has-text("删除")').first();
    if (await deleteLink.isVisible()) {
      await deleteLink.click();

      await expect(page.locator('.t-dialog__header:has-text("确认删除")').last()).toBeVisible({ timeout: 5000 });

      const visibleCancel = page.locator('.t-dialog__footer button:has-text("取消")').last();
      if (await visibleCancel.isVisible()) {
        await visibleCancel.click();
      } else {
        await page.keyboard.press('Escape');
      }
    }
  });

  test('10. 工艺路线 - 节点选择和排序区域', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 切换到路线 tab
    await page.getByText('工艺路线', { exact: true }).click();
    await page.waitForLoadState('networkidle');

    // 点击新增路线
    await page.click('button:has-text("新增路线")');

    await expect(page.locator('.t-dialog__header:has-text("新增工艺路线")')).toBeVisible({ timeout: 5000 });

    // 表单内应包含节点选择下拉（按标题定位可见弹窗内的 select）
    const groupDialog2 = page.locator('.t-dialog').filter({ hasText: '新增工艺路线' });
    await expect(groupDialog2.locator('.t-select').first()).toBeVisible({ timeout: 5000 });

    // 关闭弹窗
    await page.keyboard.press('Escape');
  });

  // ========== API 连通性 ==========

  test('11. 工艺节点 API 列表接口连通', async ({ request }) => {
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' },
    });
    expect(loginRes.status()).toBe(200);
    const loginData = await loginRes.json();
    const token = loginData.token;

    const response = await request.get(`${API_BASE}/api/process-node/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('12. 工艺路线 API 列表接口连通', async ({ request }) => {
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' },
    });
    expect(loginRes.status()).toBe(200);
    const loginData = await loginRes.json();
    const token = loginData.token;

    const response = await request.get(`${API_BASE}/api/process-group/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  // ========== 侧边栏路由 ==========

  test('13. 侧边栏显示工艺管理菜单', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard/base');

    // 展开主数据菜单
    const masterMenu = page.locator('.t-menu__item:has-text("主数据"), .t-default-menu .t-menu-item:has-text("主数据")');
    await masterMenu.first().click();

    // 子菜单中应包含"工艺管理"
    await expect(page.locator('text=工艺管理').first()).toBeVisible({ timeout: 5000 });
  });
});
