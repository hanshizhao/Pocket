/**
 * FEAT-024: P3 完整销售流程集成测试 - E2E
 * 报价6步审批 + 退审 + 合同导入 + 合同审核 + 状态筛选搜索
 */
import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://127.0.0.1:5000';

test.describe.serial('FEAT-024: P3 完整销售流程验证', () => {
  // Shared state across serial tests
  let offerId: number;
  let rejectionOfferId: number;
  let contractId: number;
  let adminToken: string;
  const TS = Date.now();

  async function getAdminToken(request: APIRequestContext): Promise<string> {
    const res = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' },
    });
    expect(res.status()).toBe(200);
    return (await res.json()).token;
  }

  async function login(page: Page) {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForSelector('input[placeholder*="请输入账号"]', { timeout: 10000 });
    await page.fill('input[placeholder*="请输入账号"]', 'admin');
    await page.fill('input[placeholder*="请输入登录密码"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/dashboard/, { timeout: 15000 });
  }

  async function loginAndNavigate(page: Page, path: string) {
    await login(page);
    await page.goto(`${BASE_URL}${path}`);
    await page.waitForLoadState('networkidle');
  }

  /**
   * 点击审批按钮 → 等待确认对话框 → 确认操作 → 等待 API 响应
   * 用于报价审批流程（技术审核/销售审核/总经理审核，含确认对话框）
   */
  async function approveWithDialog(page: Page, buttonText: string, confirmText: string, apiPath: string) {
    const responsePromise = page.waitForResponse(
      resp => resp.url().includes(apiPath) && resp.status() === 200,
    );
    await page.click(`button:has-text("${buttonText}")`);
    const dialog = page.locator('.t-dialog:visible');
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await dialog.locator(`button:has-text("${confirmText}")`).click();
    await responsePromise;
  }

  // ========== 1. 报价完整审批流程 ==========
  test('1. offer_full_approval_flow — 创建→化验室报价→销售报价→技术审核→销售审核→总经理审核→完成', async ({ page, request }) => {
    adminToken = await getAdminToken(request);

    // 1a. API 创建报价（2 条颜色明细）
    const res = await request.post(`${API_BASE}/api/offer/post`, {
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: `OFFER-FULL-${TS}`,
        customerName: '集成审批客户',
        breadth: '150cm',
        lightSource: 'D65',
        remark: 'FEAT-024 完整审批流程',
        items: [
          { colorName: '深蓝', colorSpec: 'AATCC', colorQuantity: '2000米', colorExample: '样卡B' },
          { colorName: '浅灰', colorSpec: 'ISO', colorQuantity: '1000米', colorExample: '样卡C' },
        ],
      },
    });
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(data.succeeded).toBe(true);
    expect(typeof data.data).toBe('number');
    offerId = data.data;

    // 1b. 浏览器打开详情页
    await loginAndNavigate(page, `/sales/offer/detail/${offerId}`);
    await expect(page.locator('.t-card').first()).toBeVisible({ timeout: 5000 });

    // 初始状态 — "提交化验室报价" 按钮可见
    await expect(page.locator('button:has-text("提交化验室报价")')).toBeVisible({ timeout: 5000 });

    // 1c. 化验室报价 — 填写价格输入框并提交
    const labInputs = page.locator('.t-table .t-input-number input');
    const labCount = await labInputs.count();
    expect(labCount).toBeGreaterThanOrEqual(2); // 2 items = 2 price inputs
    for (let i = 0; i < labCount; i++) {
      await labInputs.nth(i).fill(String(10 + i * 5));
    }
    const labResPromise = page.waitForResponse(resp => resp.url().includes('/api/offer/lab-price'));
    await page.click('button:has-text("提交化验室报价")');
    await labResPromise;

    // 1d. 销售报价 — 刷新确认状态变更
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button:has-text("提交销售报价")')).toBeVisible({ timeout: 10000 });
    const salerInputs = page.locator('.t-table .t-input-number input');
    const salerCount = await salerInputs.count();
    for (let i = 0; i < salerCount; i++) {
      await salerInputs.nth(i).fill(String(15 + i * 5));
    }
    const salerResPromise = page.waitForResponse(resp => resp.url().includes('/api/offer/saler-price'));
    await page.click('button:has-text("提交销售报价")');
    await salerResPromise;

    // 1e. 技术审核 — 通过（弹出确认对话框）
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button:has-text("技术审核通过")')).toBeVisible({ timeout: 10000 });
    await approveWithDialog(page, '技术审核通过', '确认通过', '/api/offer/tech-review');

    // 1f. 销售审核 — 通过
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button:has-text("销售审核通过")')).toBeVisible({ timeout: 10000 });
    await approveWithDialog(page, '销售审核通过', '确认通过', '/api/offer/saler-review');

    // 1g. 总经理审核 — 通过
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button:has-text("总经理审核通过")')).toBeVisible({ timeout: 10000 });
    await approveWithDialog(page, '总经理审核通过', '确认通过', '/api/offer/boss-review');

    // 1h. 验证完成 — "报价已完成" 标签可见
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.t-tag:has-text("报价已完成")')).toBeVisible({ timeout: 5000 });

    // API 双重验证最终状态为 5
    const checkRes = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(checkRes.status()).toBe(200);
    const checkData = await checkRes.json();
    expect(checkData.succeeded).toBe(true);
    expect(checkData.data.status).toBe(5);
    // 验证审批人字段已填充
    expect(checkData.data.labPriceUser).toBeTruthy();
    expect(checkData.data.salerPriceUser).toBeTruthy();
    expect(checkData.data.techReviewUser).toBeTruthy();
    expect(checkData.data.salerReviewUser).toBeTruthy();
    expect(checkData.data.bossReviewUser).toBeTruthy();
    // 验证价格已填入
    expect(checkData.data.items[0].labPrice).toBeGreaterThan(0);
    expect(checkData.data.items[0].salerPrice).toBeGreaterThan(0);
  });

  // ========== 2. 报价退审流程 ==========
  test('2. offer_rejection_flow — 技术退审→状态回退→验证退审记录→重新走流程→完成', async ({ page, request }) => {
    // 2a. API 创建报价
    const createRes = await request.post(`${API_BASE}/api/offer/post`, {
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: `OFFER-REJECT-${TS}`,
        customerName: '集成退审客户',
        breadth: '160cm',
        lightSource: 'TL84',
        remark: 'FEAT-024 退审测试',
        items: [
          { colorName: '大红', colorSpec: 'GB', colorQuantity: '500米', colorExample: '样卡D' },
        ],
      },
    });
    expect(createRes.status()).toBe(200);
    const createData = await createRes.json();
    expect(createData.succeeded).toBe(true);
    rejectionOfferId = createData.data;

    // 获取 item IDs 用于 API 推进状态（使用 API 直接推进化验室/销售报价，UI 部分已在 Test 1 验证）
    const detailRes = await request.get(`${API_BASE}/api/offer/by-id?id=${rejectionOfferId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const detailData = await detailRes.json();
    const items = detailData.data.items;

    // 化验室报价 (status 0→1)
    await request.put(`${API_BASE}/api/offer/lab-price`, {
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      data: {
        offerId: rejectionOfferId,
        items: items.map((it: any) => ({ itemId: it.id, price: 12.5 })),
      },
    });

    // 销售报价 (status 1→2)
    await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      data: {
        offerId: rejectionOfferId,
        items: items.map((it: any) => ({ itemId: it.id, price: 18.0 })),
      },
    });

    // 2b. 浏览器打开详情 — 执行技术退审
    await loginAndNavigate(page, `/sales/offer/detail/${rejectionOfferId}`);
    await page.waitForLoadState('networkidle');

    // 应处于待技术审核状态
    await expect(page.locator('button:has-text("技术退审")')).toBeVisible({ timeout: 5000 });

    // 点击"技术退审"
    const rejectResPromise = page.waitForResponse(resp => resp.url().includes('/api/offer/tech-review'));
    await page.click('button:has-text("技术退审")');
    const rejectDialog = page.locator('.t-dialog:visible');
    await expect(rejectDialog).toBeVisible({ timeout: 5000 });

    // 填写退审原因（必填字段）
    await rejectDialog.locator('textarea').fill('色样不符合标准，请重新化验');
    await rejectDialog.locator('button:has-text("确认退审")').click();
    await rejectResPromise;

    // 2c. 验证状态回退到 0（待化验室报价）
    const afterRejectRes = await request.get(`${API_BASE}/api/offer/by-id?id=${rejectionOfferId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const afterReject = await afterRejectRes.json();
    expect(afterReject.data.status).toBe(0);

    // 验证退审记录（Comment）存在
    expect(afterReject.data.comments.length).toBeGreaterThan(0);
    const rejectComment = afterReject.data.comments[0];
    expect(rejectComment.type).toBe(0); // 技术退审 type=0
    expect(rejectComment.content).toBe('色样不符合标准，请重新化验');

    // 2d. 重新走完整流程 — 化验室报价
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button:has-text("提交化验室报价")')).toBeVisible({ timeout: 5000 });

    const labInputs = page.locator('.t-table .t-input-number input');
    const labCount = await labInputs.count();
    for (let i = 0; i < labCount; i++) {
      await labInputs.nth(i).fill(String(13 + i));
    }
    const labResPromise = page.waitForResponse(resp => resp.url().includes('/api/offer/lab-price'));
    await page.click('button:has-text("提交化验室报价")');
    await labResPromise;

    // 销售报价
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('button:has-text("提交销售报价")')).toBeVisible({ timeout: 5000 });
    const salerInputs = page.locator('.t-table .t-input-number input');
    const salerCount = await salerInputs.count();
    for (let i = 0; i < salerCount; i++) {
      await salerInputs.nth(i).fill(String(20 + i));
    }
    const salerResPromise = page.waitForResponse(resp => resp.url().includes('/api/offer/saler-price'));
    await page.click('button:has-text("提交销售报价")');
    await salerResPromise;

    // 技术审核通过
    await page.reload();
    await page.waitForLoadState('networkidle');
    await approveWithDialog(page, '技术审核通过', '确认通过', '/api/offer/tech-review');

    // 销售审核通过
    await page.reload();
    await page.waitForLoadState('networkidle');
    await approveWithDialog(page, '销售审核通过', '确认通过', '/api/offer/saler-review');

    // 总经理审核通过
    await page.reload();
    await page.waitForLoadState('networkidle');
    await approveWithDialog(page, '总经理审核通过', '确认通过', '/api/offer/boss-review');

    // 验证完成
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.t-tag:has-text("报价已完成")')).toBeVisible({ timeout: 5000 });
  });

  // ========== 3. 合同从报价导入 ==========
  test('3. contract_import_from_offer — 选择已完成报价→导入→确认字段映射', async ({ page, request }) => {
    await loginAndNavigate(page, '/sales/contract');

    // 打开导入弹窗 — 等待报价列表 API 返回
    const offerListResPromise = page.waitForResponse(resp => resp.url().includes('/api/offer/list') && resp.url().includes('status=5'));
    await page.click('button:has-text("从报价导入")');
    const dialog = page.locator('.t-dialog');
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await offerListResPromise;

    // 确认有已完成的报价可导入
    const radios = dialog.locator('.t-radio');
    const radioCount = await radios.count();
    expect(radioCount).toBeGreaterThanOrEqual(1);

    // 选择第一个已完成报价
    await radios.first().click();
    await page.waitForTimeout(300);

    // 确认导入 — 等待 API 响应确保导入完成
    const importResPromise = page.waitForResponse(resp => resp.url().includes('/api/contract/import-offer'));
    await dialog.locator('button:has-text("确认导入")').click();
    await importResPromise;

    // 等待跳转到合同详情页
    await page.waitForURL(/\/sales\/contract\/detail\/\d+/, { timeout: 15000 });

    // 提取合同 ID
    const urlMatch = page.url().match(/\/detail\/(\d+)/);
    expect(urlMatch).not.toBeNull();
    contractId = parseInt(urlMatch![1], 10);
    expect(contractId).toBeGreaterThan(0);

    // 验证详情页展示
    await expect(page.locator('.t-card').first()).toBeVisible({ timeout: 5000 });

    // 通过 API 验证合同数据正确
    const contractRes = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(contractRes.status()).toBe(200);
    const contract = await contractRes.json();
    expect(contract.succeeded).toBe(true);
    expect(contract.data.status).toBe(0); // 未审核
    // 报价中的客户名称应映射到合同
    expect(contract.data.customerName).toBeTruthy();
    // 颜色明细从报价导入
    expect(contract.data.colors.length).toBeGreaterThan(0);
    // 验证颜色明细字段映射
    const firstColor = contract.data.colors[0];
    expect(firstColor.name).toBeTruthy();
  });

  // ========== 4. 合同审核流程 ==========
  test('4. contract_approval_flow — 销售审核→总工审核→生产审核→完成', async ({ page, request }) => {
    await loginAndNavigate(page, `/sales/contract/detail/${contractId}`);

    // 4a. 销售审核通过 (status 0→1)
    await expect(page.locator('button:has-text("销售审核通过")')).toBeVisible({ timeout: 5000 });
    const salesResPromise = page.waitForResponse(resp => resp.url().includes('/api/contract/sales-approve'));
    await page.click('button:has-text("销售审核通过")');
    await salesResPromise;

    // 4b. 总工审核通过 (status 1→2)
    // 合同详情页审批后自动 fetchDetail 刷新，等待新状态按钮出现
    await expect(page.locator('button:has-text("总工审核通过")')).toBeVisible({ timeout: 10000 });
    const chiefResPromise = page.waitForResponse(resp => resp.url().includes('/api/contract/chief-approve'));
    await page.click('button:has-text("总工审核通过")');
    await chiefResPromise;

    // 4c. 生产审核通过 (status 2→3)
    await expect(page.locator('button:has-text("生产审核通过")')).toBeVisible({ timeout: 10000 });
    const prodResPromise = page.waitForResponse(resp => resp.url().includes('/api/contract/production-approve'));
    await page.click('button:has-text("生产审核通过")');
    await prodResPromise;

    // 4d. 验证完成 — "审核已完成" 标签
    await expect(page.locator('.t-tag:has-text("审核已完成")')).toBeVisible({ timeout: 10000 });

    // 确认审核按钮已消失（全部审批完成）
    await expect(page.locator('button:has-text("销售审核通过")')).not.toBeVisible();
    await expect(page.locator('button:has-text("总工审核通过")')).not.toBeVisible();
    await expect(page.locator('button:has-text("生产审核通过")')).not.toBeVisible();

    // API 验证合同最终状态为 3（生产已审核）
    const verifyRes = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(verifyRes.status()).toBe(200);
    const verifyData = await verifyRes.json();
    expect(verifyData.succeeded).toBe(true);
    expect(verifyData.data.status).toBe(3);
  });

  // ========== 5. 状态筛选和搜索 ==========
  test('5. status_filter_and_search — 报价列表Tab切换+搜索+合同列表Tab切换+搜索', async ({ page }) => {
    // ---- 报价列表 ----
    await loginAndNavigate(page, '/sales/offer');

    // Tab 切换到"已完成"
    await page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '已完成' }).first().click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
    // 验证已完成 Tab 下有数据（Test 1 创建的已完成报价应在此列）
    await expect(page.locator('.t-table tbody tr').first()).toBeVisible({ timeout: 5000 });

    // Tab 切换回"全部"
    await page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '全部' }).first().click();
    await page.waitForLoadState('networkidle');

    // 搜索报价
    await page.fill('input[placeholder="订单编号/客户名称"]', `OFFER-FULL-${TS}`);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });

    // 验证搜索结果包含我们的报价
    await expect(page.locator('.t-table').getByText(`OFFER-FULL-${TS}`)).toBeVisible({ timeout: 5000 });

    // 重置
    await page.click('button:has-text("重置")');
    await page.waitForLoadState('networkidle');

    // ---- 合同列表 ----
    await page.goto(`${BASE_URL}/sales/contract`);
    await page.waitForLoadState('networkidle');

    // Tab 切换到"生产已审核"
    await page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '生产已审核' }).first().click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
    // 验证生产已审核 Tab 下有数据（Test 4 创建的合同应在此列）
    await expect(page.locator('.t-table tbody tr').first()).toBeVisible({ timeout: 5000 });

    // Tab 切换回"全部"
    await page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '全部' }).first().click();
    await page.waitForLoadState('networkidle');

    // 搜索合同
    await page.fill('input[placeholder="订单编号/客户名称"]', '集成');
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
    // 验证搜索结果包含关键词
    await expect(page.locator('.t-table').getByText('集成')).toBeVisible({ timeout: 5000 });

    // 重置
    await page.click('button:has-text("重置")');
    await page.waitForLoadState('networkidle');
  });
});
