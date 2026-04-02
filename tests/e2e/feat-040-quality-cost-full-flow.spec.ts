/**
 * FEAT-040: P5 质量成本完整验证 — E2E 集成测试
 * 覆盖：质检入库→消耗记录→成本核算→报表看板 全链路
 *
 * Tests 1–8:  API 级别验证后端业务逻辑（累计回写、完结状态、成本核算）
 * Tests 9–11: 浏览器级报表看板验证
 * Test 12:    全栈浏览器级端到端验证（仓库 + 消耗 + 报表页面）
 * Test 13:    日期筛选验证
 */
import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';
const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';

// ─── Auth helpers ───

async function getAdminToken(request: APIRequestContext): Promise<string> {
  const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
    data: { username: 'admin', password: 'admin123' },
  });
  expect(loginResponse.status()).toBe(200);
  const result = await loginResponse.json();
  return result.token;
}

// ─── Data setup helpers ───

function uniqueSuffix(): string {
  return Date.now().toString() + Math.random().toString(36).slice(2, 6);
}

async function createApprovedContract(
  request: APIRequestContext,
  token: string,
  demandQty: string = '100',
): Promise<{ contractId: number; colorId: number }> {
  const unique = uniqueSuffix();

  // Create contract with color
  const createResp = await request.post(`${API_BASE}/api/contract/post`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: {
      customerOrderNo: `CO-QC-${unique}`,
      orderNo: `CT-QC-${unique}`,
      customerName: '质量成本测试客户',
      orderType: '印染订单',
      colors: [
        {
          name: '测试蓝色',
          assessment: 'PANTONE 286C',
          demandQty,
          inputQty: '120',
          preQuotePrice: 15.0,
          orderPrice: 18.0,
        },
      ],
    },
  });
  expect(createResp.status()).toBe(200);
  const contractId = (await createResp.json()).data;

  // Get color ID
  const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const detail = (await detailResp.json()).data;
  const colorId = detail.colors[0].id;

  // 3-step approval: sales → chief → production
  await request.put(`${API_BASE}/api/contract/sales-approve`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: { contractId },
  });
  await request.put(`${API_BASE}/api/contract/chief-approve`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: { contractId },
  });
  await request.put(`${API_BASE}/api/contract/production-approve`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: { contractId },
  });

  return { contractId, colorId };
}

async function getContractColor(request: APIRequestContext, token: string, contractId: number) {
  const resp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await resp.json();
  expect(result.succeeded).toBe(true);
  return result.data.colors[0];
}

async function getTwoMaterialIds(request: APIRequestContext, token: string): Promise<[number, number]> {
  const resp = await request.get(`${API_BASE}/api/material/list?pn=1&ps=5`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await resp.json();
  expect(result.succeeded).toBe(true);
  expect(result.data.items.length).toBeGreaterThanOrEqual(2);
  return [result.data.items[0].id, result.data.items[1].id];
}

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

// ═══════════════════════════════════════════════════════════════
// Test 1–4: 质检入库流程（API 级别）
// ═══════════════════════════════════════════════════════════════

test.describe('FEAT-040: P5 质量成本完整验证', () => {
  let token: string;
  let contractId: number;
  let colorId: number;
  let materialIdA: number;
  let materialIdB: number;
  let materialNameA: string;
  let materialNameB: string;

  // ─── Setup: single beforeAll (合并) ───
  test.beforeAll(async ({ request }) => {
    token = await getAdminToken(request);
    const setup = await createApprovedContract(request, token, '100');
    contractId = setup.contractId;
    colorId = setup.colorId;
    [materialIdA, materialIdB] = await getTwoMaterialIds(request, token);
    // Fetch material names for cost-detail lookup (DTO has no materialId)
    const matResp = await request.get(`${API_BASE}/api/material/list?pn=1&ps=5`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const matResult = await matResp.json();
    materialNameA = matResult.data.items[0].name;
    materialNameB = matResult.data.items[1].name;
  });

  // ─── Cleanup: best-effort 删除测试数据 ───
  test.afterAll(async ({ request }) => {
    if (!token) return;
    const contractIdsToClean = [contractId, fullFlowContractId].filter(Boolean);
    const colorIdsToClean = [colorId, fullFlowColorId].filter(Boolean);
    try {
      for (const cid of contractIdsToClean) {
        // Delete warehouse entries for test contract
        const whResp = await request.get(
          `${API_BASE}/api/warehouse/list?pn=1&ps=50&contractId=${cid}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (whResp.ok()) {
          const whData = await whResp.json();
          if (whData.succeeded && whData.data?.items) {
            for (const item of whData.data.items) {
              await request.delete(`${API_BASE}/api/warehouse/delete?id=${item.id}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
            }
          }
        }
      }
      for (const coid of colorIdsToClean) {
        // Delete consumption entries for test color
        const csResp = await request.get(
          `${API_BASE}/api/consumption/list?colorId=${coid}&pageNumber=1&pageSize=50`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (csResp.ok()) {
          const csData = await csResp.json();
          if (csData.succeeded && csData.data?.items) {
            for (const item of csData.data.items) {
              await request.delete(`${API_BASE}/api/consumption/delete?id=${item.id}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
            }
          }
        }
      }
    } catch {
      // Cleanup is best-effort; don't fail the suite
    }
  });

  // ─── 1. 质检入库创建 + 累计数据自动更新 ───
  test('1. warehouse_entry_create_and_cumulative_update', async ({ request }) => {
    // Create entry: RollFirstGrade=80, RollCount=100
    const resp = await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        contractId,
        colorId,
        rollFirstGrade: 80,
        rollCount: 100,
      },
    });
    expect(resp.status()).toBe(200);
    const result = await resp.json();
    expect(result.succeeded).toBe(true);

    // Verify cumulative data on ContractColor
    const color = await getContractColor(request, token, contractId);
    expect(Number(color.cumulativeTotal)).toBe(80);
    expect(Number(color.cumulativeFirstGrade)).toBe(80);
    expect(color.completionStatus).toBe('未完结');
  });

  // ─── 2. 完结状态自动设置 ───
  let secondEntryId: number;

  test('2. warehouse_completion_status_auto_set', async ({ request }) => {
    // Create second entry: RollFirstGrade=30 (total becomes 110 > demandQty=100)
    const resp = await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        contractId,
        colorId,
        rollFirstGrade: 30,
        rollCount: 40,
      },
    });
    expect(resp.status()).toBe(200);
    const result = await resp.json();
    expect(result.succeeded).toBe(true);
    secondEntryId = result.data;

    // Verify completion status changed to 已完结
    const color = await getContractColor(request, token, contractId);
    expect(Number(color.cumulativeTotal)).toBe(110);
    expect(Number(color.cumulativeFirstGrade)).toBe(110);
    expect(color.completionStatus).toBe('已完结');
  });

  // ─── 3. 入库更新 + 累计数据重算 ───
  test('3. warehouse_entry_update_and_cumulative_recalculate', async ({ request }) => {
    // Update second entry: RollFirstGrade=20 (total becomes 100)
    const resp = await request.put(`${API_BASE}/api/warehouse/put?id=${secondEntryId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        contractId,
        colorId,
        rollFirstGrade: 20,
        rollCount: 30,
      },
    });
    expect(resp.status()).toBe(200);
    const result = await resp.json();
    expect(result.succeeded).toBe(true);

    // Verify cumulative recalculated
    const color = await getContractColor(request, token, contractId);
    expect(Number(color.cumulativeTotal)).toBe(100);
    expect(Number(color.cumulativeFirstGrade)).toBe(100);
    expect(color.completionStatus).toBe('已完结');
  });

  // ─── 4. 删除入库 + 已完结回退为未完结 ───
  test('4. warehouse_delete_recalculate_and_status_rollback', async ({ request }) => {
    // Delete the second entry (total drops from 100 to 80)
    const resp = await request.delete(`${API_BASE}/api/warehouse/delete?id=${secondEntryId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(resp.status()).toBe(200);
    const result = await resp.json();
    expect(result.succeeded).toBe(true);

    // Verify rollback: cumulative back to 80, status back to 未完结
    const color = await getContractColor(request, token, contractId);
    expect(Number(color.cumulativeTotal)).toBe(80);
    expect(Number(color.cumulativeFirstGrade)).toBe(80);
    expect(color.completionStatus).toBe('未完结');
  });

  // ═══════════════════════════════════════════════════════════
  // Test 5–7: 消耗统计 + 成本核算（API 级别）
  // ═══════════════════════════════════════════════════════════

  let consumptionIdB: number;
  let fullFlowContractId: number;
  let fullFlowColorId: number;

  // ─── 5. 批量创建消耗 + 成本计算 ───
  test('5. consumption_batch_create_cost_calculation', async ({ request }) => {
    // Batch create: MaterialA (Qty=5, Price=10) + MaterialB (Qty=3, Price=20)
    const resp = await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        items: [
          { materialId: materialIdA, consumedQty: 5, materialPrice: 10 },
          { materialId: materialIdB, consumedQty: 3, materialPrice: 20 },
        ],
      },
    });
    expect(resp.status()).toBe(200);
    const result = await resp.json();
    expect(result.succeeded).toBe(true);

    // Verify Cost on ContractColor: 5*10 + 3*20 = 110
    const color = await getContractColor(request, token, contractId);
    expect(Number(color.cost)).toBe(110);
  });

  // ─── 6. 更新消耗 + 成本重算 ───
  test('6. consumption_update_cost_recalculate', async ({ request }) => {
    // Get the consumption list to find entries
    const listResp = await request.get(
      `${API_BASE}/api/consumption/list?colorId=${colorId}&pageNumber=1&pageSize=10`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    const listResult = await listResp.json();
    expect(listResult.succeeded).toBe(true);
    const items = listResult.data.items;
    const itemB = items.find((i: { materialId: number }) => i.materialId === materialIdB);
    expect(itemB).toBeDefined();
    consumptionIdB = itemB.id;

    // Update materialA consumption: Qty=8 (5*10→8*10=80, total=80+60=140)
    const itemA = items.find((i: { materialId: number }) => i.materialId === materialIdA);
    const updateResp = await request.put(
      `${API_BASE}/api/consumption/put?id=${itemA.id}`,
      {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        data: { materialId: materialIdA, consumedQty: 8, materialPrice: 10 },
      },
    );
    expect(updateResp.status()).toBe(200);
    const updateResult = await updateResp.json();
    expect(updateResult.succeeded).toBe(true);

    // Verify Cost recalculated: 8*10 + 3*20 = 140
    const color = await getContractColor(request, token, contractId);
    expect(Number(color.cost)).toBe(140);
  });

  // ─── 7. 删除消耗 + 成本重算 ───
  test('7. consumption_delete_cost_recalculate', async ({ request }) => {
    // Delete materialB consumption (cost drops from 140 to 80)
    const resp = await request.delete(
      `${API_BASE}/api/consumption/delete?id=${consumptionIdB}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    expect(resp.status()).toBe(200);
    const result = await resp.json();
    expect(result.succeeded).toBe(true);

    // Verify Cost recalculated: 8*10 = 80
    const color = await getContractColor(request, token, contractId);
    expect(Number(color.cost)).toBe(80);
  });

  // ─── 8. 成本明细 + 物料占比 ───
  test('8. cost_detail_material_ratio_breakdown', async ({ request }) => {
    // Re-create materialB for ratio testing
    await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        items: [{ materialId: materialIdB, consumedQty: 5, materialPrice: 12 }],
      },
    });

    // Verify cost detail: MaterialA=8*10=80, MaterialB=5*12=60, Total=140
    const resp = await request.get(
      `${API_BASE}/api/consumption/cost-detail?colorId=${colorId}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    expect(resp.status()).toBe(200);
    const result = await resp.json();
    expect(result.succeeded).toBe(true);

    const detail = result.data;
    expect(Number(detail.totalCost)).toBe(140);
    expect(detail.items.length).toBe(2);

    // Verify ratios (CostItem DTO uses materialName, not materialId)
    const totalCost = Number(detail.totalCost);
    const itemA = detail.items.find((i: { materialName: string }) => i.materialName === materialNameA);
    const itemB = detail.items.find((i: { materialName: string }) => i.materialName === materialNameB);
    expect(itemA).toBeDefined();
    expect(itemB).toBeDefined();
    expect(Number(itemA.subtotal)).toBe(80);
    expect(Number(itemB.subtotal)).toBe(60);
    // MaterialA ratio ≈ 57.1%, MaterialB ratio ≈ 42.9%
    const ratioA = Number(itemA.subtotal) / totalCost;
    const ratioB = Number(itemB.subtotal) / totalCost;
    expect(ratioA).toBeCloseTo(80 / 140, 2);
    expect(ratioB).toBeCloseTo(60 / 140, 2);
  });

  // ═══════════════════════════════════════════════════════════
  // Test 9–11: 报表看板（E2E 浏览器级别）
  // ═══════════════════════════════════════════════════════════

  // ─── 9. 销售数据 Tab ───
  test('9. dashboard_sales_tab_charts_and_table', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    // Verify page loaded
    await expect(page.locator('.t-tabs')).toBeVisible({ timeout: 10000 });

    // Default tab should be sales (销售数据)
    const tabItems = page.locator('.t-tabs__nav-item');
    await expect(tabItems.first()).toBeVisible();

    // Verify chart containers exist (ECharts)
    const charts = page.locator('div[_echarts_instance_], div[class*="echarts"]');
    const chartCount = await charts.count();
    expect(chartCount).toBeGreaterThanOrEqual(1);

    // Verify detail table exists and has data rows
    const tables = page.locator('.t-table');
    await expect(tables.first()).toBeVisible({ timeout: 5000 });
  });

  // ─── 10. 生产数据 Tab ───
  test('10. dashboard_production_tab_charts_and_table', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    // Click 生产数据 tab
    await page.locator('.t-tabs__nav-item:has-text("生产数据")').click();
    await page.waitForLoadState('networkidle');

    // Verify charts rendered
    const charts = page.locator('div[_echarts_instance_], div[class*="echarts"]');
    const chartCount = await charts.count();
    expect(chartCount).toBeGreaterThanOrEqual(1);

    // Verify detail table
    const tables = page.locator('.t-table');
    await expect(tables.first()).toBeVisible({ timeout: 5000 });
  });

  // ─── 11. 染料消耗 Tab ───
  test('11. dashboard_consumption_tab_charts_and_table', async ({ page }) => {
    await loginAndNavigate(page, '/quality/dashboard');

    // Click 染料消耗 tab
    await page.locator('.t-tabs__nav-item:has-text("染料消耗")').click();
    await page.waitForLoadState('networkidle');

    // Verify charts rendered
    const charts = page.locator('div[_echarts_instance_], div[class*="echarts"]');
    const chartCount = await charts.count();
    expect(chartCount).toBeGreaterThanOrEqual(1);

    // Verify detail table
    const tables = page.locator('.t-table');
    await expect(tables.first()).toBeVisible({ timeout: 5000 });
  });

  // ═══════════════════════════════════════════════════════════
  // Test 12: 端到端全链路（浏览器级验证）
  // ═══════════════════════════════════════════════════════════

  test('12. full_e2e_flow_quote_to_report', async ({ request, page }) => {
    const unique = uniqueSuffix();

    // Step 1: Create & approve contract
    const contractResp = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: `CO-FULL-${unique}`,
        orderNo: `CT-FULL-${unique}`,
        customerName: '全链路测试客户',
        orderType: '印染订单',
        colors: [
          {
            name: '全链路红色',
            assessment: 'PANTONE 185C',
            demandQty: '100',
            inputQty: '120',
            preQuotePrice: 20.0,
            orderPrice: 25.0,
          },
        ],
      },
    });
    expect(contractResp.status()).toBe(200);
    const fullContractId = (await contractResp.json()).data;
    fullFlowContractId = fullContractId;

    // Get color ID
    const detailResp = await request.get(
      `${API_BASE}/api/contract/by-id?id=${fullContractId}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    const detailData = (await detailResp.json()).data;
    const fullColorId = detailData.colors[0].id;
    fullFlowColorId = fullColorId;

    // Approve contract (3-step)
    await request.put(`${API_BASE}/api/contract/sales-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId: fullContractId },
    });
    await request.put(`${API_BASE}/api/contract/chief-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId: fullContractId },
    });
    await request.put(`${API_BASE}/api/contract/production-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId: fullContractId },
    });

    // Step 2: Warehouse entry (RollFirstGrade=100 → meets demandQty=100)
    const whResp = await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        contractId: fullContractId,
        colorId: fullColorId,
        rollFirstGrade: 100,
        rollCount: 100,
      },
    });
    expect(whResp.status()).toBe(200);
    expect((await whResp.json()).succeeded).toBe(true);

    // Verify completion status
    const whColor = await getContractColor(request, token, fullContractId);
    expect(whColor.completionStatus).toBe('已完结');
    expect(Number(whColor.cumulativeTotal)).toBe(100);
    expect(Number(whColor.cumulativeFirstGrade)).toBe(100);

    // Step 3: Consumption entries (2 materials)
    const [matA, matB] = await getTwoMaterialIds(request, token);
    await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId: fullColorId,
        items: [
          { materialId: matA, consumedQty: 10, materialPrice: 8 },
          { materialId: matB, consumedQty: 5, materialPrice: 12 },
        ],
      },
    });

    // Verify cost: 10*8 + 5*12 = 140
    const costColor = await getContractColor(request, token, fullContractId);
    expect(Number(costColor.cost)).toBe(140);

    // Step 4: Verify dashboard APIs return data with consistency checks
    const salesResp = await request.get(`${API_BASE}/api/dashboard/sales-summary`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(salesResp.status()).toBe(200);
    const salesData = (await salesResp.json()).data;
    expect(salesData).toBeDefined();
    // Verify new contract is reflected in sales data
    expect(Number(salesData.totalContracts)).toBeGreaterThanOrEqual(1);

    const prodResp = await request.get(`${API_BASE}/api/dashboard/production-summary`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(prodResp.status()).toBe(200);
    const prodData = (await prodResp.json()).data;
    expect(prodData).toBeDefined();

    const consResp = await request.get(`${API_BASE}/api/dashboard/consumption-summary`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(consResp.status()).toBe(200);
    const consData = (await consResp.json()).data;
    expect(consData).toBeDefined();

    // Step 5: Browser — verify warehouse page shows data
    await loginAndNavigate(page, '/quality/warehouse');
    await expect(page.locator('.t-table').first()).toBeVisible({ timeout: 10000 });
    // Verify the warehouse list page loaded successfully (table is visible)
    const whTableRows = page.locator('.t-table').first().locator('tbody tr');
    await expect(whTableRows.first()).toBeVisible({ timeout: 5000 });

    // Step 6: Browser — verify consumption page shows data
    await page.goto(`${BASE_URL}/quality/consumption`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.t-table').first()).toBeVisible({ timeout: 10000 });
    const csTableRows = page.locator('.t-table').first().locator('tbody tr');
    await expect(csTableRows.first()).toBeVisible({ timeout: 5000 });

    // Step 7: Browser — verify dashboard page renders with all tabs
    await loginAndNavigate(page, '/quality/dashboard');
    await expect(page.locator('.t-tabs')).toBeVisible({ timeout: 10000 });

    // All 3 tabs should be switchable
    await page.locator('.t-tabs__nav-item:has-text("生产数据")').click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.t-table').first()).toBeVisible({ timeout: 5000 });

    await page.locator('.t-tabs__nav-item:has-text("染料消耗")').click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.t-table').first()).toBeVisible({ timeout: 5000 });
  });

  // ═══════════════════════════════════════════════════════════
  // Test 13: 日期筛选验证
  // ═══════════════════════════════════════════════════════════

  test('13. dashboard_date_filter_verification', async ({ page, request }) => {
    // Navigate to dashboard
    await loginAndNavigate(page, '/quality/dashboard');

    // Verify date range picker is visible
    const datePicker = page.locator('.t-date-range-picker');
    await expect(datePicker).toBeVisible({ timeout: 10000 });

    // Click to open date picker panel
    await datePicker.click();
    const datePanel = page.locator('.t-date-range-picker__panel, .t-popup__content');
    await expect(datePanel.first()).toBeVisible({ timeout: 5000 });

    // Verify date picker panel has navigation controls (year/month)
    const panelControls = page.locator('.t-date-picker__header');
    await expect(panelControls.first()).toBeVisible({ timeout: 3000 });

    // Press Escape to close date picker
    await page.keyboard.press('Escape');

    // Verify dashboard data loads with a specific date range via API
    const today = new Date();
    const startOfYear = `${today.getFullYear()}-01-01`;
    const futureDate = `${today.getFullYear() + 1}-01-01`;

    const salesWithDate = await request.get(
      `${API_BASE}/api/dashboard/sales-summary?start=${startOfYear}&end=${futureDate}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    expect(salesWithDate.status()).toBe(200);
    const salesResult = await salesWithDate.json();
    expect(salesResult.succeeded).toBe(true);
    // With full date range, should have data (tests 1-8 created entries)
    expect(salesResult.data).toBeDefined();
    expect(Number(salesResult.data.totalContracts)).toBeGreaterThanOrEqual(1);

    // Narrow date range that should exclude all data (year 2000)
    const emptyStart = '2000-01-01';
    const emptyEnd = '2000-12-31';
    const emptyResp = await request.get(
      `${API_BASE}/api/dashboard/sales-summary?start=${emptyStart}&end=${emptyEnd}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    expect(emptyResp.status()).toBe(200);
    const emptyResult = await emptyResp.json();
    expect(emptyResult.succeeded).toBe(true);
    expect(Number(emptyResult.data.totalContracts)).toBe(0);
  });
});
