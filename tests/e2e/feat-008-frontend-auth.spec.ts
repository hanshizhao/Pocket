/**
 * FEAT-008: 前端认证对接 - E2E 测试
 * ✅ 适用于：前端登录页面、认证流程
 * ⚠️ 强制要求：必须验证页面可访问、核心元素可见
 */
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-008: 前端认证对接', () => {

  test('1. 登录页面可访问', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);

    // 验证没有 JavaScript 错误
    const consoleErrors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // 验证登录表单可见
    await page.waitForSelector('input', { timeout: 10000 });

    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') && !e.includes('Warning:')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('2. 正确凭据登录成功', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // 填写用户名密码
    await page.fill('input[placeholder*="用户名"], input[type="text"]', 'admin');
    await page.fill('input[placeholder*="密码"], input[type="password"]', 'admin123');

    // 点击登录按钮
    await page.click('button[type="submit"], button:has-text("登录")');

    // 验证跳转到首页
    await page.waitForURL(/dashboard|index/, { timeout: 15000 });
    expect(page.url()).not.toContain('/login');
  });

  test('3. 错误密码登录失败', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.fill('input[placeholder*="用户名"], input[type="text"]', 'admin');
    await page.fill('input[placeholder*="密码"], input[type="password"]', 'wrongpassword');

    await page.click('button[type="submit"], button:has-text("登录")');

    // 验证仍在登录页或显示错误提示
    await page.waitForTimeout(2000);
    const isError = page.url().includes('/login')
      || await page.locator('.t-message, [data-sonner-toast]').count() > 0;
    expect(isError).toBeTruthy();
  });

  test('4. Token 持久化 - 刷新后保持登录', async ({ page }) => {
    // 先登录
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.fill('input[placeholder*="用户名"], input[type="text"]', 'admin');
    await page.fill('input[placeholder*="密码"], input[type="password"]', 'admin123');
    await page.click('button[type="submit"], button:has-text("登录")');
    await page.waitForURL(/dashboard|index/, { timeout: 15000 });

    // 刷新页面
    await page.reload();
    await page.waitForLoadState('networkidle');

    // 验证仍然在首页（未跳转回登录页）
    expect(page.url()).not.toContain('/login');
  });

  test('5. 未登录访问受保护页面跳转到登录', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard/base`);
    await page.waitForLoadState('networkidle');

    // 应该被重定向到登录页
    expect(page.url()).toContain('/login');
  });
});
