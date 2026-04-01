/**
 * FEAT-010: P1 完整流程集成测试 — 登录→权限→用户管理→角色管理
 * ✅ 适用于：P1 基础设施全链路 E2E 验证
 */
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://127.0.0.1:5000';

test.describe.configure({ mode: 'serial' });

// Helper: 登录并导航到目标页面
async function loginAndNavigate(page: any, targetPath: string) {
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
// 注意：后端 AuthAppService.Login 标记 [NonUnify]，返回扁平 { token, userId, ... } 而非 { succeeded, data: {...} }
async function getAdminToken(request: any): Promise<string> {
  const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
    data: { username: 'admin', password: 'admin123' },
  });
  expect(loginResponse.status()).toBe(200);
  const result = await loginResponse.json();
  return result.token;
}

// 生成唯一标识避免测试冲突
const uid = Date.now().toString(36);
const TEST_USER = {
  username: `testuser_${uid}`,
  password: 'Test123456',
  realName: `测试用户_${uid}`,
  phone: '13800000001',
  department: '测试部门',
};
const TEST_ROLE = {
  name: `测试角色_${uid}`,
  code: `TEST_ROLE_${uid}`,
  description: '集成测试自动创建',
};

test.describe('FEAT-010: P1 完整流程集成测试', () => {
  // ─── 1. 登录与导航 ───
  test('1. 登录成功并跳转首页', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForSelector('input[placeholder*="请输入账号"]', { timeout: 10000 });
    await page.fill('input[placeholder*="请输入账号"]', 'admin');
    await page.fill('input[placeholder*="请输入登录密码"]', 'admin123');
    await page.click('button[type="submit"]');

    // 验证跳转到 dashboard
    await page.waitForURL(/dashboard/, { timeout: 15000 });
    expect(page.url()).toContain('dashboard');
  });

  test('2. 侧边栏显示系统管理菜单', async ({ page }) => {
    await loginAndNavigate(page, '/dashboard');

    // 侧边栏菜单（使用更精确的选择器避免匹配到 header 菜单）
    const sidebarMenu = page.locator('.t-menu.t-menu--scroll');
    await expect(sidebarMenu).toBeVisible({ timeout: 10000 });

    // 查找系统管理菜单项（可能需要展开）
    const systemMenu = sidebarMenu.locator('.t-menu__item:has-text("系统管理")');
    await expect(systemMenu.first()).toBeVisible({ timeout: 5000 });
  });

  // ─── 2. 用户管理 CRUD 完整流程 ───
  test('3. 用户管理 — 创建用户', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');

    // 点击新增用户
    await page.click('button:has-text("新增用户")');
    await page.waitForSelector('.t-dialog__body', { timeout: 5000 });

    // 填写表单
    await page.fill('.t-dialog input[placeholder="请输入用户名"]', TEST_USER.username);
    await page.fill('.t-dialog input[placeholder="请输入密码"]', TEST_USER.password);
    await page.fill('.t-dialog input[placeholder="请输入真实姓名"]', TEST_USER.realName);
    await page.fill('.t-dialog input[placeholder="请输入手机号"]', TEST_USER.phone);
    await page.fill('.t-dialog input[placeholder="请输入部门"]', TEST_USER.department);

    // 选择角色（从下拉列表选第一个）
    const roleSelect = page.locator('.t-dialog .t-select:has(input[placeholder="请选择角色"])');
    if (await roleSelect.isVisible()) {
      await roleSelect.click();
      const firstOption = page.locator('.t-select-option').first();
      await firstOption.click();
    }

    // 提交
    await page.click('.t-dialog button[type="submit"]');
    await page.waitForSelector('.t-message', { timeout: 10000 });
  });

  test('4. 用户管理 — 编辑用户', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');
    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    // 搜索刚创建的用户
    await page.fill('input[placeholder="用户名"]', TEST_USER.username);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    // 验证搜索结果存在
    await expect(page.locator(`.t-table:has-text("${TEST_USER.username}")`)).toBeVisible({ timeout: 5000 });

    // 点击编辑
    const editLink = page.locator(`.t-table:has-text("${TEST_USER.username}") a:has-text("编辑")`);
    await editLink.first().click();
    await page.waitForSelector('.t-dialog__body', { timeout: 5000 });

    // 修改真实姓名
    const realNameInput = page.locator('.t-dialog input[placeholder="请输入真实姓名"]');
    await realNameInput.fill(`${TEST_USER.realName}_edited`);

    await page.click('.t-dialog button[type="submit"]');
    await page.waitForSelector('.t-message', { timeout: 10000 });
  });

  // ─── 3. 角色管理 CRUD 完整流程 ───
  test('5. 角色管理 — 创建角色', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');

    // 点击新增角色
    await page.click('button:has-text("新增角色")');
    await page.waitForSelector('.t-dialog__body', { timeout: 5000 });

    // 填写表单
    await page.fill('.t-dialog input[placeholder="请输入角色名称"]', TEST_ROLE.name);
    await page.fill('.t-dialog input[placeholder="请输入角色编码"]', TEST_ROLE.code);
    await page.fill('.t-dialog textarea[placeholder="请输入角色描述"]', TEST_ROLE.description);

    await page.click('.t-dialog button[type="submit"]');
    await page.waitForSelector('.t-message', { timeout: 10000 });
  });

  test('6. 角色管理 — 权限设置', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');
    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    // 搜索刚创建的角色
    await page.fill('input[placeholder="角色名称/编码"]', TEST_ROLE.name);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    // 验证搜索结果存在
    await expect(page.locator(`.t-table:has-text("${TEST_ROLE.name}")`)).toBeVisible({ timeout: 5000 });

    // 点击权限设置
    const permLink = page.locator(`.t-table:has-text("${TEST_ROLE.name}") a:has-text("权限设置")`);
    await permLink.first().click();
    await page.waitForSelector('.t-dialog:has-text("权限设置")', { timeout: 5000 });

    // 验证权限树可见
    const permTree = page.locator('.t-tree');
    await expect(permTree).toBeVisible({ timeout: 5000 });

    // 勾选第一个权限节点
    const firstCheckbox = page.locator('.t-tree .t-checkbox').first();
    if (await firstCheckbox.isVisible()) {
      await firstCheckbox.click();
    }

    // 保存权限（确定按钮）
    const dialog = page.locator('.t-dialog:has-text("权限设置")');
    await dialog.locator('button:has-text("确定")').click();
    await page.waitForSelector('.t-message', { timeout: 10000 });
  });

  test('7. 角色管理 — 编辑角色', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');
    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    // 搜索角色
    await page.fill('input[placeholder="角色名称/编码"]', TEST_ROLE.name);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    // 验证搜索结果存在
    await expect(page.locator(`.t-table:has-text("${TEST_ROLE.name}")`)).toBeVisible({ timeout: 5000 });

    // 点击编辑
    const editLink = page.locator(`.t-table:has-text("${TEST_ROLE.name}") a:has-text("编辑")`);
    await editLink.first().click();
    await page.waitForSelector('.t-dialog__body', { timeout: 5000 });

    // 修改描述
    const descInput = page.locator('.t-dialog textarea[placeholder="请输入角色描述"]');
    await descInput.fill(`${TEST_ROLE.description}_edited`);

    await page.click('.t-dialog button[type="submit"]');
    await page.waitForSelector('.t-message', { timeout: 10000 });
  });

  // ─── 4. 新创建用户能正常登录 ───
  test('8. 新创建用户能正常登录', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForSelector('input[placeholder*="请输入账号"]', { timeout: 10000 });
    await page.fill('input[placeholder*="请输入账号"]', TEST_USER.username);
    await page.fill('input[placeholder*="请输入登录密码"]', TEST_USER.password);
    await page.click('button[type="submit"]');

    // 验证登录成功跳转
    await page.waitForURL(/dashboard/, { timeout: 15000 });
    expect(page.url()).toContain('dashboard');
  });

  // ─── 5. API 验证新用户权限 ───
  test('9. 新用户 API 登录获取 token', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: TEST_USER.username, password: TEST_USER.password },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    // [NonUnify] 返回扁平结构，无 succeeded/data 包装
    expect(result.token).toBeTruthy();
    expect(result.username).toBe(TEST_USER.username);
  });

  // ─── 6. 删除用户并验证无法登录 ───
  test('10. 用户管理 — 删除用户', async ({ page }) => {
    await loginAndNavigate(page, '/system/user');
    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    // 搜索目标用户
    await page.fill('input[placeholder="用户名"]', TEST_USER.username);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    // 验证搜索结果存在
    await expect(page.locator(`.t-table:has-text("${TEST_USER.username}")`)).toBeVisible({ timeout: 5000 });

    // 点击删除
    const deleteLink = page.locator(`.t-table:has-text("${TEST_USER.username}") a:has-text("删除")`);
    await deleteLink.first().click();

    // 确认删除对话框
    const confirmDialog = page.locator('.t-dialog:has-text("确认删除")');
    await expect(confirmDialog).toBeVisible({ timeout: 5000 });
    await confirmDialog.locator('button:has-text("确认")').click();
    await page.waitForSelector('.t-message', { timeout: 10000 });
  });

  test('11. 已删除用户无法登录', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForSelector('input[placeholder*="请输入账号"]', { timeout: 10000 });
    await page.fill('input[placeholder*="请输入账号"]', TEST_USER.username);
    await page.fill('input[placeholder*="请输入登录密码"]', TEST_USER.password);
    await page.click('button[type="submit"]');

    // 验证登录失败 — 仍在登录页
    await page.waitForURL(/login/, { timeout: 10000 });
    expect(page.url()).toContain('login');
  });

  // ─── 7. 删除测试角色（清理） ───
  test('12. 角色管理 — 删除角色', async ({ page }) => {
    await loginAndNavigate(page, '/system/role');
    await page.waitForSelector('.t-table tbody tr', { timeout: 10000 });

    // 搜索角色
    await page.fill('input[placeholder="角色名称/编码"]', TEST_ROLE.name);
    await page.click('button:has-text("查询")');
    await page.waitForLoadState('networkidle');

    // 验证搜索结果存在
    await expect(page.locator(`.t-table:has-text("${TEST_ROLE.name}")`)).toBeVisible({ timeout: 5000 });

    // 点击删除
    const deleteLink = page.locator(`.t-table:has-text("${TEST_ROLE.name}") a:has-text("删除")`);
    await deleteLink.first().click();

    // 确认删除
    const confirmDialog = page.locator('.t-dialog:has-text("确认删除")');
    await expect(confirmDialog).toBeVisible({ timeout: 5000 });
    await confirmDialog.locator('button:has-text("确认")').click();
    await page.waitForSelector('.t-message', { timeout: 10000 });
  });

  // ─── 8. 未登录访问受保护页面跳转到登录页 ───
  test('13. 未登录访问受保护页面跳转到登录页', async ({ page }) => {
    // 先确保没有登录状态
    await page.goto(`${BASE_URL}/login`);
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.context().clearCookies();

    // 尝试直接访问用户管理页面
    await page.goto(`${BASE_URL}/system/user`);

    // 应被重定向到登录页
    await page.waitForURL(/login/, { timeout: 10000 });
    expect(page.url()).toContain('login');
  });

  // ─── 9. API 权限验证 ───
  test('14. API 无 token 访问受保护接口返回 401', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/user/list?PageNumber=1&PageSize=10`);
    expect(response.status()).toBe(401);
  });

  test('15. API 有效 token 访问受保护接口返回 200', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/user/list?PageNumber=1&PageSize=10`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });
});
