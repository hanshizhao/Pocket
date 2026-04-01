/**
 * FEAT-006: 后端种子数据 — SeedDataService API 运行时验证
 *
 * 验证种子数据是否正确初始化：
 * - 25 条 Permission 记录（系统管理/主数据/销售/生产/质量成本）
 * - 7 个 Role 记录（管理员/业务员/合同审核/化验室/生产车间/技术审核/总经理）
 * - ADMIN 角色（Id=101）拥有全部 25 条权限
 * - admin 用户（admin/admin123）可登录且角色为 ADMIN
 */
import { test, expect, APIRequestContext } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-006: 种子数据初始化验证', () => {

  async function getAdminToken(request: APIRequestContext): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    expect(result.token).toBeDefined();
    return result.token;
  }

  test('1. admin 用户登录成功', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.username).toBe('admin');
    expect(result.realName).toBe('系统管理员');
    expect(result.roleCode).toBe('ADMIN');
    expect(result.token).toBeDefined();
  });

  test('2. 权限树包含 25 条权限（5 个模块）', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/permission/tree`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);

    const tree = result.data;
    expect(Array.isArray(tree)).toBeTruthy();

    // 递归统计所有权限节点
    function countNodes(nodes: any[]): number {
      let count = 0;
      for (const node of nodes) {
        count++;
        if (node.children && node.children.length > 0) {
          count += countNodes(node.children);
        }
      }
      return count;
    }

    expect(countNodes(tree)).toBe(25);

    // 验证 5 个顶级模块
    const topNames = tree.map((n: any) => n.name);
    expect(topNames).toContain('系统管理');
    expect(topNames).toContain('主数据');
    expect(topNames).toContain('销售管理');
    expect(topNames).toContain('生产管理');
    expect(topNames).toContain('质量成本');
  });

  test('3. 角色列表包含 7 个角色', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/role/list?pageNumber=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.totalItemCount).toBe(7);

    const codes = result.data.items.map((r: any) => r.code);
    expect(codes).toContain('ADMIN');
    expect(codes).toContain('SALES');
    expect(codes).toContain('CONTRACT_REVIEW');
    expect(codes).toContain('LAB');
    expect(codes).toContain('PRODUCTION');
    expect(codes).toContain('TECH');
    expect(codes).toContain('BOSS');
  });

  test('4. ADMIN 角色（Id=101）拥有全部权限', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/role/permissions?roleId=101`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);

    const permissionIds: number[] = result.data;
    expect(permissionIds.length).toBe(25);
    // 验证包含 1-25 所有 ID
    for (let i = 1; i <= 25; i++) {
      expect(permissionIds).toContain(i);
    }
  });

  test('5. 用户列表包含 admin 用户', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/user/list?pageNumber=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);

    const adminUser = result.data.items.find((u: any) => u.username === 'admin');
    expect(adminUser).toBeDefined();
    expect(adminUser.realName).toBe('系统管理员');
    expect(adminUser.roleName).toBe('管理员');
  });

  test('6. 错误密码登录失败', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'wrongpassword' }
    });
    expect(response.status()).toBe(500);
  });
});
