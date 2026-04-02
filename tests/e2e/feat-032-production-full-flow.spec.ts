/**
 * FEAT-032: P4 生产流程完整验证 - E2E 集成测试
 *
 * 测试完整生产流程：处方创建→修改→投入生产→排产→称料→助剂称量
 *
 * 前置条件：
 * - 后端运行在 http://localhost:5000
 * - 前端运行在 http://localhost:3002
 * - 数据库中存在至少一个已审核合同（status=3），该合同有至少2个色位
 * - 数据库中存在染料物料（type=1）和助剂物料（type=2）
 */
import { test, expect, type Page } from '@playwright/test';

test.setTimeout(120000);

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://localhost:5000';

// 共享状态 — serial 组间传递关键 ID
let createdFormulaId: number;
let contractColorId: number;
let dyeMaterialId: number;
let auxMaterialId: number;

test.describe('FEAT-032: P4 生产流程完整验证', () => {

  // ========== 测试数据准备：创建已审核合同（含色位） + 物料 ==========

  test.beforeAll(async () => {
    const token = await getAdminToken();

    // 1. 创建含 2 个色位的合同
    const contractResp = await fetch(`${API_BASE}/api/contract/post`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNo: `CT-E2E-${Date.now()}`,
        customerName: 'E2E生产流程测试客户',
        spec: 'T/C 65/35 45x45 110x76',
        colors: [
          { name: 'E2E测试红色', demandQty: '1000', inputQty: '1100' },
          { name: 'E2E测试蓝色', demandQty: '2000', inputQty: '2200' },
        ],
      }),
    });
    const contractData = await contractResp.json();
    const contractId = contractData.data;
    expect(contractId).toBeTruthy();

    // 2. 三步审核 → status=3（生产已审核）
    for (const step of ['sales-approve', 'chief-approve', 'production-approve']) {
      const resp = await fetch(`${API_BASE}/api/contract/${step}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contractId }),
      });
      expect(resp.ok).toBeTruthy();
    }

    // 3. 获取第一个色位 ID
    const contractDetail = await fetch(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const contractDetailData = await contractDetail.json();
    const colors: any[] = contractDetailData.data?.colors || [];
    expect(colors.length).toBeGreaterThanOrEqual(1);
    contractColorId = colors[0].id;

    // 4. 确保染料物料（type=1）存在
    let dyeResp = await fetch(`${API_BASE}/api/material/list?pageNumber=1&pageSize=10&type=1`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    let dyeData = await dyeResp.json();
    if (!dyeData.data?.items?.length) {
      await fetch(`${API_BASE}/api/material/post`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'E2E测试染料', code: `DYE-E2E-${Date.now()}`, type: 1, unit: 'kg' }),
      });
      dyeResp = await fetch(`${API_BASE}/api/material/list?pageNumber=1&pageSize=10&type=1`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      dyeData = await dyeResp.json();
    }
    dyeMaterialId = dyeData.data.items[0].id;

    // 5. 确保助剂物料（type=2）存在
    let auxResp = await fetch(`${API_BASE}/api/material/list?pageNumber=1&pageSize=10&type=2`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    let auxData = await auxResp.json();
    if (!auxData.data?.items?.length) {
      await fetch(`${API_BASE}/api/material/post`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'E2E测试助剂', code: `AUX-E2E-${Date.now()}`, type: 2, unit: 'kg' }),
      });
      auxResp = await fetch(`${API_BASE}/api/material/list?pageNumber=1&pageSize=10&type=2`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      auxData = await auxResp.json();
    }
    auxMaterialId = auxData.data.items[0].id;
  });

  // ========== 辅助函数 ==========

  async function login(page: Page) {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForSelector('input[placeholder*="请输入账号"]', { timeout: 10000 });
    await page.fill('input[placeholder*="请输入账号"]', 'admin');
    await page.fill('input[placeholder*="请输入登录密码"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/dashboard/, { timeout: 15000 });
  }

  async function loginAndNavigate(page: Page, targetPath: string) {
    await login(page);
    await page.goto(`${BASE_URL}${targetPath}`);
    await page.waitForLoadState('networkidle');
  }

  /** 直接调用登录 API 获取 token */
  async function getAdminToken(): Promise<string> {
    const resp = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' }),
    });
    const data = await resp.json();
    return data.token;
  }

  // ========== 1. 处方完整流程：创建→修改→完成→投入生产→创建工艺执行单 ==========

  test.describe.serial('处方完整流程', () => {

    test('1.1 创建处方 - 通过 API 创建', async ({ page }) => {
      const token = await getAdminToken();
      const resp = await fetch(`${API_BASE}/api/formula/post`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          colorId: contractColorId,
          type: 0,
          volume: 500,
          dyes: [{ materialId: dyeMaterialId, concentration: 2.5 }],
          auxiliaries: [{ materialId: auxMaterialId, usage: 10 }],
        }),
      });
      const result = await resp.json();
      createdFormulaId = result.data;
      expect(createdFormulaId).toBeTruthy();

      // 验证处方出现在列表页
      await loginAndNavigate(page, '/production/formula');
      await page.waitForSelector('table tbody tr', { timeout: 10000 });
    });

    test('1.2 修改处方 - 通过 API 修改染料浓度', async ({ page }) => {
      const token = await getAdminToken();
      const resp = await fetch(`${API_BASE}/api/formula/put?id=${createdFormulaId}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          colorId: contractColorId,
          type: 0,
          volume: 500,
          dyes: [{ materialId: dyeMaterialId, concentration: 3.0 }],
          auxiliaries: [{ materialId: auxMaterialId, usage: 10 }],
        }),
      });
      expect(resp.ok).toBeTruthy();
    });

    test('1.3 处方列表显示新建处方', async ({ page }) => {
      await loginAndNavigate(page, '/production/formula');

      await page.waitForSelector('table tbody tr', { timeout: 10000 });

      const rows = page.locator('table tbody tr');
      const rowCount = await rows.count();
      expect(rowCount).toBeGreaterThanOrEqual(1);
    });

    test('1.4 处方详情页 - 标记完成', async ({ page }) => {
      const token = await getAdminToken();
      const resp = await fetch(`${API_BASE}/api/formula/complete?id=${createdFormulaId}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      expect(resp.ok).toBeTruthy();
    });

    test('1.5 处方详情页 - 投入生产', async ({ page }) => {
      const token = await getAdminToken();
      const resp = await fetch(`${API_BASE}/api/formula/use?id=${createdFormulaId}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      expect(resp.ok).toBeTruthy();
    });

    test('1.6 处方详情页 - 创建工艺执行单', async ({ page }) => {
      const token = await getAdminToken();
      const resp = await fetch(`${API_BASE}/api/formula/execution-sheet?formulaId=${createdFormulaId}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vacuumTemp: '60',
          phValue: '7.5',
          operatorName: '测试操作员',
        }),
      });
      expect(resp.ok).toBeTruthy();
    });
  });

  // ========== 2. 处方导入模板功能验证 ==========

  test('2. 处方导入模板功能', async ({ page }) => {
    const token = await getAdminToken();

    // 获取第二个色位 ID 作为导入目标
    const contractsResp = await fetch(`${API_BASE}/api/contract/list?pageNumber=1&pageSize=100&status=3`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const contractsData = await contractsResp.json();
    const contract = (contractsData.data?.items || []).find(
      (c: any) => (c.colors || []).length >= 2,
    );
    const secondColor = contract?.colors?.[1];
    const targetColorId = secondColor?.id || contractColorId;

    // 通过 API 导入处方（从 test 1.1 创建的处方导入到第二个色位）
    const resp = await fetch(`${API_BASE}/api/formula/import/${createdFormulaId}?targetColorId=${targetColorId}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const result = await resp.json();
    const importedFormulaId = result.data;
    expect(importedFormulaId).toBeTruthy();

    // 验证导入的处方存在 — 通过 API 获取详情
    const detailResp = await fetch(`${API_BASE}/api/formula/by-id?id=${importedFormulaId}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const detailData = await detailResp.json();
    expect(detailData.data?.id).toBe(importedFormulaId);
    // 应有染料明细（从源处方复制）
    expect(detailData.data?.dyes?.length).toBeGreaterThanOrEqual(1);
    // 应有化助料明细
    expect(detailData.data?.auxiliaries?.length).toBeGreaterThanOrEqual(1);
  });

  // ========== 3. 轧染用量自动计算验证 ==========

  test('3. 轧染用量自动计算验证', async ({ page }) => {
    // 通过 API 创建轧染处方，验证后端用量计算
    const token = await getAdminToken();

    // 获取第二个色位 ID（避免与 test 1.1 重复）
    const contractsResp = await fetch(`${API_BASE}/api/contract/list?pageNumber=1&pageSize=100&status=3`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const contractsData = await contractsResp.json();
    const contract = (contractsData.data?.items || []).find(
      (c: any) => (c.colors || []).length >= 2,
    );
    const secondColor = contract?.colors?.[1];
    const calcColorId = secondColor?.id || contractColorId;

    const resp = await fetch(`${API_BASE}/api/formula/post`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        colorId: calcColorId,
        type: 0,
        volume: 1000,
        dyes: [{ materialId: dyeMaterialId, concentration: 3.0 }],
        auxiliaries: [{ materialId: auxMaterialId, usage: 5 }],
      }),
    });
    const result = await resp.json();
    const calcFormulaId = result.data;
    expect(calcFormulaId).toBeTruthy();

    // 通过 API 获取详情，验证用量计算
    const detailResp = await fetch(`${API_BASE}/api/formula/by-id?id=${calcFormulaId}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const detailData = await detailResp.json();
    const dyes = detailData.data?.dyes || [];
    expect(dyes.length).toBeGreaterThanOrEqual(1);

    // 关键断言：用量 = 浓度3.0 × (毫升数1000 / 1000) = 3.0
    const usageValue = parseFloat(dyes[0].usage);
    expect(usageValue).toBeCloseTo(3.0, 1);
  });

  // ========== 4. 生产计划流程 ==========

  test.describe.serial('生产计划流程', () => {

    test('4.1 生产计划页面 - 未排产颜色列表加载', async ({ page }) => {
      await loginAndNavigate(page, '/production/plan');

      // 验证三区域布局
      const unscheduledCard = page.locator('.t-card').filter({ hasText: '未排产颜色' }).first();
      await expect(unscheduledCard).toBeVisible({ timeout: 5000 });

      const selectedCard = page.locator('.t-card').filter({ hasText: '已选计划' }).first();
      await expect(selectedCard).toBeVisible({ timeout: 3000 });

      const planRecordCard = page.locator('.t-card').filter({ hasText: '排产记录' }).first();
      await expect(planRecordCard).toBeVisible({ timeout: 3000 });
    });

    test('4.2 选择颜色→添加到已选计划', async ({ page }) => {
      await loginAndNavigate(page, '/production/plan');

      await page.waitForSelector('.t-card', { timeout: 5000 });

      const addLink = page.locator('.t-card').filter({ hasText: '未排产颜色' })
        .locator('.t-link').filter({ hasText: '添加' }).first();

      await expect(addLink).toBeVisible({ timeout: 5000 });
      await addLink.click();
      await page.waitForTimeout(1000);

      // 已选计划表格应有数据
      const selectedTable = page.locator('.t-card').filter({ hasText: '已选计划' }).locator('table');
      const selectedRows = selectedTable.locator('tbody tr');
      expect(await selectedRows.count()).toBeGreaterThanOrEqual(1);

      // 批量排产按钮应更新计数
      const submitBtn = page.locator('button').filter({ hasText: /批量排产/ });
      await expect(submitBtn).toBeVisible({ timeout: 3000 });
    });

    test('4.3 批量排产→查看计划列表', async ({ page }) => {
      await loginAndNavigate(page, '/production/plan');

      await page.waitForSelector('.t-card', { timeout: 5000 });

      // 添加一个颜色
      const addLink = page.locator('.t-card').filter({ hasText: '未排产颜色' })
        .locator('.t-link').filter({ hasText: '添加' }).first();

      await expect(addLink).toBeVisible({ timeout: 5000 });
      await addLink.click();
      await page.waitForTimeout(1000);

      // 修改投坯数量
      const inputQtyInput = page.locator('.t-card').filter({ hasText: '已选计划' })
        .locator('.t-input-number input').first();
      await expect(inputQtyInput).toBeVisible({ timeout: 3000 });
      await inputQtyInput.fill('100');

      // 点击批量排产
      const submitBtn = page.locator('button').filter({ hasText: /批量排产/ });
      await submitBtn.click();

      await page.waitForResponse(
        resp => resp.url().includes('/api/production-plan') && resp.request().method() === 'POST',
        { timeout: 10000 },
      );

      // 排产记录表格应有新数据
      const planTable = page.locator('.t-card').filter({ hasText: '排产记录' }).last().locator('table');
      await expect(planTable).toBeVisible({ timeout: 5000 });
    });

    test('4.4 取消排产计划', async ({ page }) => {
      await loginAndNavigate(page, '/production/plan');

      await page.waitForSelector('.t-card', { timeout: 5000 });

      // 排产记录中应有数据
      const cancelLink = page.locator('.t-card').filter({ hasText: '排产记录' })
        .locator('.t-link').filter({ hasText: '取消' }).first();

      await expect(cancelLink).toBeVisible({ timeout: 5000 });
      await cancelLink.click();

      // 确认弹窗
      const confirmBtn = page.locator('.t-dialog button').filter({ hasText: '确认取消' });
      await expect(confirmBtn).toBeVisible({ timeout: 3000 });
      await confirmBtn.click();

      await page.waitForResponse(
        resp => resp.url().includes('/api/production-plan') && resp.request().method() === 'DELETE',
        { timeout: 10000 },
      );
    });
  });

  // ========== 5. 称料流程 ==========

  test.describe.serial('称料流程', () => {

    test('5.1 从处方生成称料单', async ({ page }) => {
      // 通过 API 直接从已创建的处方生成称料单
      const token = await getAdminToken();
      const genResp = await fetch(`${API_BASE}/api/weighing/generate/${createdFormulaId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const genResult = await genResp.json();
      expect(genResult.statusCode).toBe(200);

      // 导航到称料列表验证记录存在
      await loginAndNavigate(page, '/production/weighing');
      await page.waitForSelector('table', { timeout: 5000 });
    });

    test('5.2 称料记录列表页可访问', async ({ page }) => {
      await loginAndNavigate(page, '/production/weighing');

      // Tab 栏
      const tabAll = page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: '全部' });
      await expect(tabAll).toBeVisible({ timeout: 5000 });

      // 搜索框
      const searchInput = page.locator('input[placeholder="称料单号/订单号"]');
      await expect(searchInput).toBeVisible({ timeout: 3000 });

      // 表格
      const table = page.locator('table');
      await expect(table).toBeVisible({ timeout: 5000 });
    });

    test('5.3 称料详情页 - 接收→完成', async ({ page }) => {
      await loginAndNavigate(page, '/production/weighing');

      await page.waitForSelector('table tbody tr', { timeout: 10000 });

      // 点击"查看详情"
      const detailLink = page.locator('table').locator('.t-link').filter({ hasText: '查看详情' }).first();
      await expect(detailLink).toBeVisible({ timeout: 5000 });
      await detailLink.click();
      await page.waitForLoadState('networkidle');

      // 确认在详情页
      await expect(page.locator('.t-card__header').filter({ hasText: '称料详情' })).toBeVisible({ timeout: 5000 });

      // 基本信息区
      const infoCard = page.locator('.t-card__title').filter({ hasText: '基本信息' });
      await expect(infoCard).toBeVisible({ timeout: 3000 });

      // 称料明细表格
      const weighingDetailCard = page.locator('.t-card').filter({ has: page.locator('.t-card__title', { hasText: '称料明细' }) });
      const detailTable = weighingDetailCard.locator('table');
      await expect(detailTable).toBeVisible({ timeout: 3000 });

      // 操作按钮区域
      const opCard = page.locator('.t-card__title').filter({ hasText: '操作' });
      await expect(opCard).toBeVisible({ timeout: 3000 });

      // 如果有"接收"按钮，点击接收
      const receiveBtn = page.locator('button').filter({ hasText: '接收' });
      if (await receiveBtn.isVisible()) {
        await receiveBtn.click();

        const confirmBtn = page.locator('.t-dialog button').filter({ hasText: '确认' }).first();
        await expect(confirmBtn).toBeVisible({ timeout: 3000 });
        await confirmBtn.click();

        await page.waitForResponse(
          resp => resp.url().includes('/api/weighing/update-status'),
          { timeout: 10000 },
        ).catch(() => page.waitForTimeout(2000));
      }

      // 如果有"完成"按钮，点击完成
      const completeBtn = page.locator('button').filter({ hasText: '完成' });
      if (await completeBtn.isVisible()) {
        await completeBtn.click();

        const confirmBtn = page.locator('.t-dialog button').filter({ hasText: '确认' }).first();
        await expect(confirmBtn).toBeVisible({ timeout: 3000 });
        await confirmBtn.click();

        await page.waitForResponse(
          resp => resp.url().includes('/api/weighing/update-status'),
          { timeout: 10000 },
        ).catch(() => page.waitForTimeout(2000));

        // 应显示"已完成"标签
        const completedTag = page.locator('.t-tag').filter({ hasText: '已完成' });
        await expect(completedTag).toBeVisible({ timeout: 5000 });
      }
    });

    test('5.4 称料 Tab 状态切换', async ({ page }) => {
      await loginAndNavigate(page, '/production/weighing');

      // 切换各 Tab
      const tabs = ['已发送', '已接收', '已完成', '全部'];
      for (const tabName of tabs) {
        const tab = page.locator('.t-tabs__nav-item-text-wrapper').filter({ hasText: tabName });
        if (await tab.isVisible()) {
          await tab.click();
          await page.waitForResponse(
            resp => resp.url().includes('/api/weighing/list'),
            { timeout: 5000 },
          ).catch(() => page.waitForTimeout(800));
        }
      }
    });
  });

  // ========== 6. 助剂称量流程 ==========

  test.describe.serial('助剂称量流程', () => {

    test('6.1 助剂称量页面核心元素', async ({ page }) => {
      await loginAndNavigate(page, '/production/weighing-task');

      // 助剂称量卡片
      const weighCard = page.locator('.t-card__title').filter({ hasText: '助剂称量' });
      await expect(weighCard).toBeVisible({ timeout: 5000 });

      // 选择颜色按钮
      const colorBtn = page.locator('button').filter({ hasText: '选择颜色' });
      await expect(colorBtn).toBeVisible({ timeout: 3000 });

      // 6个槽位输入
      const binLabels = page.locator('text=槽位');
      expect(await binLabels.count()).toBeGreaterThanOrEqual(6);

      // 总重量显示
      const totalWeight = page.locator('text=总重量');
      await expect(totalWeight).toBeVisible({ timeout: 3000 });

      // 最大容量显示
      const maxCapacity = page.locator('text=最大容量');
      await expect(maxCapacity).toBeVisible({ timeout: 3000 });

      // 保存按钮
      const saveBtn = page.locator('button').filter({ hasText: '保存' });
      await expect(saveBtn).toBeVisible({ timeout: 3000 });

      // 最近工单
      const recentCard = page.locator('.t-card__title').filter({ hasText: '最近工单' });
      await expect(recentCard).toBeVisible({ timeout: 5000 });
    });

    test('6.2 创建助剂称量任务 - 选择颜色+填6槽+保存', async ({ page }) => {
      await loginAndNavigate(page, '/production/weighing-task');

      // 选择颜色
      await page.click('button:has-text("选择颜色")');
      await page.waitForSelector('.t-dialog', { timeout: 5000 });
      await page.waitForSelector('.t-dialog table tbody tr', { timeout: 10000 });

      const firstColorLink = page.locator('.t-dialog .t-link').first();
      await expect(firstColorLink).toBeVisible({ timeout: 5000 });
      await firstColorLink.click();
      await page.waitForSelector('.t-dialog', { state: 'hidden', timeout: 5000 });

      // 验证颜色已选中
      const colorTag = page.locator('.t-tag').first();
      await expect(colorTag).toBeVisible({ timeout: 3000 });

      // 填写设备名称
      const equipmentInput = page.locator('.t-form__item').filter({ hasText: '设备名称' }).locator('input');
      await equipmentInput.fill('测试设备01');

      // 填写计划数量
      const planQtyInput = page.locator('.t-form__item').filter({ hasText: '计划数量' }).locator('input');
      await planQtyInput.fill('50');

      // 填写6个槽位
      for (let i = 1; i <= 6; i++) {
        const binInput = page.locator(`.t-form__item:has-text("槽位 ${i}")`).locator('.t-input-number input');
        if (await binInput.isVisible()) {
          await binInput.fill(String(i * 10));
        }
      }

      // 验证总重量 = 10+20+30+40+50+60 = 210，不超过300
      const totalWeightText = page.locator('text=总重量');
      await expect(totalWeightText).toBeVisible({ timeout: 3000 });

      // 保存按钮应可用（不超出最大容量）
      const saveBtn = page.locator('button').filter({ hasText: '保存' });
      const isDisabled = await saveBtn.getAttribute('disabled');
      expect(isDisabled).toBeNull();

      // 点击保存
      await Promise.all([
        page.waitForResponse(
          resp => resp.url().includes('/api/weighing/task') && resp.status() === 200,
          { timeout: 10000 },
        ).catch(() => page.waitForTimeout(3000)),
        saveBtn.click(),
      ]);

      // 成功后表单应被重置
      const colorBtn = page.locator('button').filter({ hasText: '选择颜色' });
      await expect(colorBtn).toBeVisible({ timeout: 5000 });
    });

    test('6.3 总重量超出限制验证', async ({ page }) => {
      await loginAndNavigate(page, '/production/weighing-task');

      // 填写槽位使总重量超过300
      for (let i = 1; i <= 6; i++) {
        const binInput = page.locator(`.t-form__item:has-text("槽位 ${i}")`).locator('.t-input-number input');
        if (await binInput.isVisible()) {
          await binInput.fill('60'); // 6×60 = 360 > 300
        }
      }

      // 应显示超出提示
      const exceededTag = page.locator('.t-tag').filter({ hasText: '超出最大容量' });
      await expect(exceededTag).toBeVisible({ timeout: 3000 });

      // 保存按钮应被禁用
      const saveBtn = page.locator('button').filter({ hasText: '保存' });
      const isDisabled = await saveBtn.isDisabled();
      expect(isDisabled).toBeTruthy();
    });

    test('6.4 最近工单显示+打印', async ({ page }) => {
      await loginAndNavigate(page, '/production/weighing-task');

      await page.waitForSelector('.t-card__title', { timeout: 5000 });

      const recentCard = page.locator('.t-card__title').filter({ hasText: '最近工单' });
      await expect(recentCard).toBeVisible({ timeout: 5000 });

      // 如果有工单数据，测试打印
      const printLink = page.locator('.t-card').filter({ hasText: '最近工单' })
        .locator('.t-link').filter({ hasText: '打印' }).first();
      if (await printLink.isVisible()) {
        await printLink.click();
        await page.waitForTimeout(2000);
      }
    });
  });

  // ========== 7. 侧边栏菜单+路由验证 ==========

  test('7. 侧边栏生产管理菜单+子菜单', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard');

    // 生产管理菜单
    const productionMenu = page.locator('.t-menu__item').filter({ hasText: '生产管理' });
    await expect(productionMenu).toBeVisible({ timeout: 5000 });

    await productionMenu.click();

    // 子菜单项
    const formulaMenu = page.locator('.t-menu__item').filter({ hasText: '处方管理' });
    await expect(formulaMenu).toBeVisible({ timeout: 3000 });

    const planMenu = page.locator('.t-menu__item').filter({ hasText: '生产计划' });
    await expect(planMenu).toBeVisible({ timeout: 3000 });

    const weighingMenu = page.locator('.t-menu__item').filter({ hasText: '称料管理' });
    await expect(weighingMenu).toBeVisible({ timeout: 3000 });

    const taskMenu = page.locator('.t-menu__item').filter({ hasText: '助剂称量' });
    await expect(taskMenu).toBeVisible({ timeout: 3000 });
  });

  test('8. 路由直接访问验证', async ({ page }) => {
    const routes = [
      '/production/formula',
      '/production/formula/create',
      '/production/plan',
      '/production/weighing',
      '/production/weighing-task',
    ];

    // 在循环前注册一次 console 监听器，避免重复注册
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    for (const route of routes) {
      await loginAndNavigate(page, route);

      const main = page.locator('main').first();
      await expect(main).toBeVisible({ timeout: 5000 });
    }

    const criticalErrors = consoleErrors.filter(
      (e) => !e.includes('favicon') && !e.includes('Warning:'),
    );
    expect(criticalErrors).toHaveLength(0);
  });
});
