/**
 * FEAT-017: P2 主数据完整流程集成测试
 * 物料(染料/助剂/化学品) → 机台 → 工艺节点(关联设备) → 工艺路线(选择节点+排序) → 系统参数(API)
 */
import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://127.0.0.1:5000';

test.describe.configure({ mode: 'serial' });

// 生成唯一标识避免测试冲突
const uid = Date.now().toString(36);
const TEST_MATERIALS = {
  dye: { type: 1, code: `DYE-${uid}`, name: `测试染料_${uid}`, origin: '上海', brand: '测试品牌', unit: 'kg', unitPrice: 25.5, remark: 'E2E集成测试染料' },
  auxiliary: { type: 2, code: `AUX-${uid}`, name: `测试助剂_${uid}`, origin: '广州', brand: '助剂品牌', unit: 'L', unitPrice: 18.0, remark: 'E2E集成测试助剂' },
  chemical: { type: 3, code: `CHM-${uid}`, name: `测试化学品_${uid}`, origin: '北京', brand: '化学品品牌', unit: 'kg', unitPrice: 30.0, remark: 'E2E集成测试化学品' },
};
const TEST_EQUIPMENT = { code: `EQ-${uid}`, name: `测试机台_${uid}`, remark: 'E2E集成测试机台' };
const TEST_NODE = { sequence: 100, code: `PN-${uid}`, name: `测试节点_${uid}`, remark: 'E2E集成测试节点' };
const TEST_GROUP = { code: `PG-${uid}`, name: `测试路线_${uid}`, remark: 'E2E集成测试路线' };

// 共享状态
let authToken = '';
let equipmentId = 0;
let nodeId = 0;

// Helper: 登录并导航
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

// Helper: API 登录获取 token
async function getAdminToken(request: APIRequestContext): Promise<string> {
  const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
    data: { username: 'admin', password: 'admin123' },
  });
  expect(loginResponse.status()).toBe(200);
  const result = await loginResponse.json();
  return result.token;
}

// Helper: 等待表格加载完成
async function waitForTableLoad(page: Page) {
  await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });
}

// Helper: 确认删除弹窗
async function confirmDelete(page: Page) {
  const confirmDialog = page.locator('.t-dialog:has-text("确认删除")').first();
  await expect(confirmDialog).toBeVisible({ timeout: 5000 });
  await confirmDialog.locator('button:has-text("确认")').click();
  await page.waitForSelector('.t-message', { timeout: 10000 });
}

test.describe('FEAT-017: P2 主数据完整流程', () => {

  // ─── 0. 前置：获取 API Token ───
  test('1. API 登录获取 token', async ({ request }) => {
    authToken = await getAdminToken(request);
    expect(authToken).toBeTruthy();
  });

  // ─── 一、物料管理完整流程 ───

  test('2. 物料管理 — 新增染料', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    await page.click('button:has-text("新增物料")');
    await expect(page.locator('.t-dialog__header:has-text("新增物料")')).toBeVisible({ timeout: 5000 });

    // 选择物料类型：染料
    const dialog = page.locator('.t-dialog');
    await dialog.locator('.t-select:has(input[placeholder="请选择物料类型"])').click();
    await page.locator('.t-select-option:has-text("染料")').click();

    await dialog.locator('input[placeholder="请输入物料编码"]').fill(TEST_MATERIALS.dye.code);
    await dialog.locator('input[placeholder="请输入物料名称"]').fill(TEST_MATERIALS.dye.name);
    await dialog.locator('input[placeholder="请输入产地"]').fill(TEST_MATERIALS.dye.origin);
    await dialog.locator('input[placeholder="请输入品牌"]').fill(TEST_MATERIALS.dye.brand);
    await dialog.locator('input[placeholder="请输入单位"]').fill(TEST_MATERIALS.dye.unit);
    await dialog.locator('input[placeholder="请输入单价"]').fill(String(TEST_MATERIALS.dye.unitPrice));
    await dialog.locator('textarea[placeholder="请输入备注"]').fill(TEST_MATERIALS.dye.remark);

    await dialog.locator('button[type="submit"]').click();
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('3. 物料管理 — 新增助剂', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    await page.click('button:has-text("新增物料")');
    const dialog = page.locator('.t-dialog');

    await dialog.locator('.t-select:has(input[placeholder="请选择物料类型"])').click();
    await page.locator('.t-select-option:has-text("助剂")').click();

    await dialog.locator('input[placeholder="请输入物料编码"]').fill(TEST_MATERIALS.auxiliary.code);
    await dialog.locator('input[placeholder="请输入物料名称"]').fill(TEST_MATERIALS.auxiliary.name);
    await dialog.locator('textarea[placeholder="请输入备注"]').fill(TEST_MATERIALS.auxiliary.remark);

    await dialog.locator('button[type="submit"]').click();
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('4. 物料管理 — 新增化学品', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    await page.click('button:has-text("新增物料")');
    const dialog = page.locator('.t-dialog');

    await dialog.locator('.t-select:has(input[placeholder="请选择物料类型"])').click();
    await page.locator('.t-select-option:has-text("化学品")').click();

    await dialog.locator('input[placeholder="请输入物料编码"]').fill(TEST_MATERIALS.chemical.code);
    await dialog.locator('input[placeholder="请输入物料名称"]').fill(TEST_MATERIALS.chemical.name);
    await dialog.locator('textarea[placeholder="请输入备注"]').fill(TEST_MATERIALS.chemical.remark);

    await dialog.locator('button[type="submit"]').click();
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('5. 物料管理 — 列表筛选（按类型）', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');
    await waitForTableLoad(page);

    // 选择类型筛选：染料
    await page.locator('.t-select:has(input[placeholder="物料类型"])').click();
    await page.locator('.t-select-option:has-text("染料")').click();
    await page.waitForLoadState('networkidle');

    // 验证表格中出现染料数据
    await expect(page.locator('.t-table')).toBeVisible({ timeout: 5000 });
    await expect(page.locator(`.t-table:has-text("${TEST_MATERIALS.dye.name}")`)).toBeVisible({ timeout: 5000 });
  });

  test('6. 物料管理 — 编辑物料', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    // 搜索目标物料
    await page.fill('input[placeholder="编码/名称"]', TEST_MATERIALS.dye.code);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    await expect(page.locator(`.t-table:has-text("${TEST_MATERIALS.dye.name}")`)).toBeVisible({ timeout: 5000 });

    // 点击编辑
    await page.locator(`a:has-text("编辑")`).first().click();
    await expect(page.locator('.t-dialog__header:has-text("编辑物料")')).toBeVisible({ timeout: 5000 });

    // 修改备注
    const dialog = page.locator('.t-dialog');
    await dialog.locator('textarea[placeholder="请输入备注"]').fill('已编辑_E2E');
    await dialog.locator('button[type="submit"]').click();
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('7. 物料管理 — 删除物料', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    // 搜索目标物料（化学品）
    await page.fill('input[placeholder="编码/名称"]', TEST_MATERIALS.chemical.code);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    await expect(page.locator(`.t-table:has-text("${TEST_MATERIALS.chemical.name}")`)).toBeVisible({ timeout: 5000 });

    await page.locator('a:has-text("删除")').first().click();
    await confirmDelete(page);
  });

  // ─── 二、机台管理完整流程 ───

  test('8. 机台管理 — 新增机台', async ({ page }) => {
    await loginAndNavigate(page, '/master/equipment');

    await page.click('button:has-text("新增机台")');
    await expect(page.locator('.t-dialog__header:has-text("新增机台")')).toBeVisible({ timeout: 5000 });

    const dialog = page.locator('.t-dialog');
    await dialog.locator('input[placeholder="请输入机台编码"]').fill(TEST_EQUIPMENT.code);
    await dialog.locator('input[placeholder="请输入机台名称"]').fill(TEST_EQUIPMENT.name);
    await dialog.locator('textarea[placeholder="请输入备注"]').fill(TEST_EQUIPMENT.remark);

    await dialog.locator('button[type="submit"]').click();
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('9. 机台管理 — 编辑机台', async ({ page }) => {
    await loginAndNavigate(page, '/master/equipment');
    await waitForTableLoad(page);

    // 搜索目标机台
    await page.fill('input[placeholder="编码/名称"]', TEST_EQUIPMENT.code);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    await expect(page.locator(`.t-table:has-text("${TEST_EQUIPMENT.name}")`)).toBeVisible({ timeout: 5000 });

    await page.locator('a:has-text("编辑")').first().click();
    await expect(page.locator('.t-dialog__header:has-text("编辑机台")')).toBeVisible({ timeout: 5000 });

    const dialog = page.locator('.t-dialog');
    await dialog.locator('textarea[placeholder="请输入备注"]').fill('已编辑_E2E');
    await dialog.locator('button[type="submit"]').click();
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  // ─── 三、工艺管理完整流程 ───

  test('10. 工艺节点 — 新增节点（关联设备）', async ({ page, request }) => {
    // 先通过 API 获取刚创建的设备 ID
    const equipRes = await request.get(`${API_BASE}/api/equipment/list?pageNumber=1&pageSize=50&keyword=${TEST_EQUIPMENT.code}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(equipRes.status()).toBe(200);
    const equipData = await equipRes.json();
    expect(equipData.succeeded).toBe(true);
    expect(equipData.data.items.length).toBeGreaterThanOrEqual(1);
    equipmentId = equipData.data.items[0].id;

    // 页面操作：新增节点
    await loginAndNavigate(page, '/master/process');

    await page.click('button:has-text("新增节点")');
    await expect(page.locator('.t-dialog__header:has-text("新增工艺节点")')).toBeVisible({ timeout: 5000 });

    const dialog = page.locator('.t-dialog').filter({ hasText: '新增工艺节点' });
    await dialog.locator('input[placeholder="请输入顺序"]').fill(String(TEST_NODE.sequence));
    await dialog.locator('input[placeholder="请输入节点编码"]').fill(TEST_NODE.code);
    await dialog.locator('input[placeholder="请输入节点名称"]').fill(TEST_NODE.name);
    await dialog.locator('textarea[placeholder="请输入备注"]').fill(TEST_NODE.remark);

    // 选择关联设备（多选下拉）
    const equipSelect = dialog.locator('.t-select').filter({ hasText: '关联设备' }).first();
    await expect(equipSelect).toBeVisible({ timeout: 5000 });
    await equipSelect.click();
    // 选择包含测试机台名称的选项
    const equipOption = page.locator('.t-select-option').filter({ hasText: TEST_EQUIPMENT.name }).first();
    await expect(equipOption).toBeVisible({ timeout: 5000 });
    await equipOption.click();
    // 关闭下拉
    await page.keyboard.press('Escape');

    await dialog.locator('button[type="submit"]').click();
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('11. 工艺路线 — 新增路线（选择节点+排序）', async ({ page, request }) => {
    // 先通过 API 获取刚创建的节点 ID
    const nodeRes = await request.get(`${API_BASE}/api/process-node/list?pageNumber=1&pageSize=50&keyword=${TEST_NODE.code}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(nodeRes.status()).toBe(200);
    const nodeData = await nodeRes.json();
    expect(nodeData.succeeded).toBe(true);
    expect(nodeData.data.items.length).toBeGreaterThanOrEqual(1);
    nodeId = nodeData.data.items[0].id;

    // 页面操作：切换到路线 tab
    await loginAndNavigate(page, '/master/process');
    await page.getByText('工艺路线', { exact: true }).click();
    await page.waitForLoadState('networkidle');

    // 新增路线
    await page.click('button:has-text("新增路线")');
    await expect(page.locator('.t-dialog__header:has-text("新增工艺路线")')).toBeVisible({ timeout: 5000 });

    const dialog = page.locator('.t-dialog').filter({ hasText: '新增工艺路线' });
    await dialog.locator('input[placeholder="请输入路线编码"]').fill(TEST_GROUP.code);
    await dialog.locator('input[placeholder="请输入路线名称"]').fill(TEST_GROUP.name);
    await dialog.locator('textarea[placeholder="请输入备注"]').fill(TEST_GROUP.remark);

    // 选择工艺节点（下拉选择）
    const nodeSelect = dialog.locator('.t-select:has(input[placeholder="请选择工艺节点"])').first();
    await expect(nodeSelect).toBeVisible({ timeout: 5000 });
    await nodeSelect.click();
    const nodeOption = page.locator('.t-select-option').filter({ hasText: TEST_NODE.name }).first();
    await expect(nodeOption).toBeVisible({ timeout: 5000 });
    await nodeOption.click();
    await page.keyboard.press('Escape');

    await dialog.locator('button[type="submit"]').click();
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  test('12. 工艺路线 — 查看详情（节点关联）', async ({ request }) => {
    // 通过 API 验证路线详情包含关联节点
    const groupRes = await request.get(`${API_BASE}/api/process-group/list?pageNumber=1&pageSize=50&keyword=${TEST_GROUP.code}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(groupRes.status()).toBe(200);
    const groupData = await groupRes.json();
    expect(groupData.succeeded).toBe(true);
    expect(groupData.data.items.length).toBeGreaterThanOrEqual(1);

    const groupId = groupData.data.items[0].id;

    // 获取详情
    const detailRes = await request.get(`${API_BASE}/api/process-group/by-id?id=${groupId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(detailRes.status()).toBe(200);
    const detail = await detailRes.json();
    expect(detail.succeeded).toBe(true);
    // 验证路线中包含节点
    expect(detail.data.nodes).toBeDefined();
    expect(detail.data.nodes.length).toBeGreaterThanOrEqual(1);
  });

  test('13. 工艺路线 — 编辑路线', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 切换到路线 tab
    await page.getByText('工艺路线', { exact: true }).click();
    await page.waitForLoadState('networkidle');
    await waitForTableLoad(page);

    // 搜索目标路线
    await page.fill('input[placeholder="编码/名称"]', TEST_GROUP.code);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    await expect(page.locator(`.t-table:has-text("${TEST_GROUP.name}")`)).toBeVisible({ timeout: 5000 });

    // 点击编辑
    await page.locator('a:has-text("编辑")').first().click();
    await expect(page.locator('.t-dialog__header:has-text("编辑工艺路线")')).toBeVisible({ timeout: 5000 });

    // 修改备注
    const dialog = page.locator('.t-dialog').filter({ hasText: '编辑工艺路线' });
    await dialog.locator('textarea[placeholder="请输入备注"]').fill('已编辑_E2E');
    await dialog.locator('button[type="submit"]').click();
    await expect(page.locator('.t-message').first()).toBeVisible({ timeout: 10000 });
  });

  // ─── 四、系统参数 API 验证 ───

  test('14. 系统参数 — 查看参数列表', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/system-config/parameters`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    expect(result.data.length).toBeGreaterThanOrEqual(1);
    // 验证包含 MaxWeighingCapacity 种子数据
    const maxCapacity = result.data.find((p: any) => p.key === 'MaxWeighingCapacity');
    expect(maxCapacity).toBeDefined();
    expect(maxCapacity.id).toBeDefined();
    expect(maxCapacity.value).toBeTruthy();
  });

  test('15. 系统参数 — 修改参数值', async ({ request }) => {
    // 先获取当前参数
    const getRes = await request.get(`${API_BASE}/api/system-config/parameters`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const params = await getRes.json();
    const param = params.data.find((p: any) => p.key === 'MaxWeighingCapacity');
    expect(param).toBeDefined();
    const originalValue = param.value;

    // 修改参数值（PUT + query string）
    const updateRes = await request.put(
      `${API_BASE}/api/system-config/update-parameter?id=${param.id}&value=100`,
      { headers: { Authorization: `Bearer ${authToken}` } },
    );
    expect(updateRes.status()).toBe(200);

    // 验证修改后的值
    const verifyRes = await request.get(`${API_BASE}/api/system-config/parameters`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const verifyData = await verifyRes.json();
    const updatedParam = verifyData.data.find((p: any) => p.key === 'MaxWeighingCapacity');
    expect(updatedParam.value).toBe('100');

    // 恢复原始值
    await request.put(
      `${API_BASE}/api/system-config/update-parameter?id=${param.id}&value=${originalValue}`,
      { headers: { Authorization: `Bearer ${authToken}` } },
    );
  });

  test('16. 称量槽配置 — 查看配置列表', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/system-config/bins`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    expect(result.data.length).toBe(6);
    // 验证包含种子数据（槽号 1-6）
    const bin1 = result.data.find((b: any) => b.binNumber === 1);
    expect(bin1).toBeDefined();
    expect(bin1.id).toBeDefined();
    expect(bin1.name).toBeTruthy();
  });

  test('17. 称量槽配置 — 修改槽名', async ({ request }) => {
    // 先获取第一个称量槽的数据
    const listRes = await request.get(`${API_BASE}/api/system-config/bins`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const listData = await listRes.json();
    const bin1 = listData.data.find((b: any) => b.binNumber === 1);
    expect(bin1).toBeDefined();
    const originalName = bin1.name;

    // 修改槽名（PUT + JSON body）
    const updateRes = await request.put(`${API_BASE}/api/system-config/update-bin`, {
      headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
      data: { id: bin1.id, name: 'E2E测试槽' },
    });
    expect(updateRes.status()).toBe(200);

    // 验证修改后的值
    const verifyRes = await request.get(`${API_BASE}/api/system-config/bins`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const verifyData = await verifyRes.json();
    const updatedBin = verifyData.data.find((b: any) => b.binNumber === 1);
    expect(updatedBin.name).toBe('E2E测试槽');

    // 恢复原始值
    await request.put(`${API_BASE}/api/system-config/update-bin`, {
      headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
      data: { id: bin1.id, name: originalName },
    });
  });

  // ─── 五、清理测试数据（逆序删除） ───

  test('18. 清理 — 删除工艺路线', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 切换到路线 tab
    await page.getByText('工艺路线', { exact: true }).click();
    await page.waitForLoadState('networkidle');

    // 搜索目标路线
    await page.fill('input[placeholder="编码/名称"]', TEST_GROUP.code);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    const table = page.locator('.t-table');
    if (await table.locator('td').filter({ hasText: TEST_GROUP.name }).first().isVisible().catch(() => false)) {
      await page.locator('a:has-text("删除")').first().click();
      await confirmDelete(page);
    }
  });

  test('19. 清理 — 删除工艺节点', async ({ page }) => {
    await loginAndNavigate(page, '/master/process');

    // 搜索目标节点
    await page.fill('input[placeholder="编码/名称"]', TEST_NODE.code);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    const table = page.locator('.t-table');
    if (await table.locator('td').filter({ hasText: TEST_NODE.name }).first().isVisible().catch(() => false)) {
      await page.locator('a:has-text("删除")').first().click();
      await confirmDelete(page);
    }
  });

  test('20. 清理 — 删除机台', async ({ page }) => {
    await loginAndNavigate(page, '/master/equipment');

    await page.fill('input[placeholder="编码/名称"]', TEST_EQUIPMENT.code);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    const table = page.locator('.t-table');
    if (await table.locator('td').filter({ hasText: TEST_EQUIPMENT.name }).first().isVisible().catch(() => false)) {
      await page.locator('a:has-text("删除")').first().click();
      await confirmDelete(page);
    }
  });

  test('21. 清理 — 删除染料', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    const table = page.locator('.t-table');
    await page.fill('input[placeholder="编码/名称"]', TEST_MATERIALS.dye.code);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    if (await table.locator('td').filter({ hasText: TEST_MATERIALS.dye.name }).first().isVisible().catch(() => false)) {
      await page.locator('a:has-text("删除")').first().click();
      await confirmDelete(page);
    }
  });

  test('21b. 清理 — 删除助剂', async ({ page }) => {
    await loginAndNavigate(page, '/master/material');

    const table = page.locator('.t-table');
    await page.fill('input[placeholder="编码/名称"]', TEST_MATERIALS.auxiliary.code);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    if (await table.locator('td').filter({ hasText: TEST_MATERIALS.auxiliary.name }).first().isVisible().catch(() => false)) {
      await page.locator('a:has-text("删除")').first().click();
      await confirmDelete(page);
    }
  });

  // ─── 六、侧边栏导航完整性验证 ───

  test('22. 侧边栏显示主数据所有子菜单', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard/base');

    // 展开主数据菜单
    const masterMenu = page.locator('.t-menu__item:has-text("主数据"), .t-default-menu .t-menu-item:has-text("主数据")');
    await masterMenu.first().click();

    // 验证所有子菜单可见
    await expect(page.locator('text=物料管理').first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=机台管理').first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=工艺管理').first()).toBeVisible({ timeout: 5000 });
    // 验证系统参数/称量槽配置相关菜单项（如存在）
    const sysConfigMenu = page.locator('text=系统配置');
    if (await sysConfigMenu.first().isVisible().catch(() => false)) {
      await expect(sysConfigMenu.first()).toBeVisible();
    }
  });
});
