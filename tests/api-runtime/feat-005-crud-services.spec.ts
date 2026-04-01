/**
 * FEAT-005: 后端服务 — UserService/RoleService/PermissionService CRUD + PageOutput - API 运行时验证
 *
 * 实现要点:
 * - 所有接口标记 [Authorize]，需先登录获取 Token
 * - 响应经过 Furion 统一格式包装: {succeeded: true, data: ...}
 * - Furion 路由规则：类名去 AppService → api/user|role|permission，方法名去动词前缀 → kebab-case
 * - RolePermission 复合键实体使用 DefaultDbContext 直接操作（非 IRepository）
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-005: UserService/RoleService/PermissionService CRUD', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  // ─── 用户管理 API ───

  test('1. 用户列表接口 - 返回分页结构', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/user/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { pageNumber: 1, pageSize: 10 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeDefined();
    expect(result.data.pageNumber).toBe(1);
    expect(result.data.pageSize).toBe(10);
    expect(typeof result.data.totalItemCount).toBe('number');
    expect(typeof result.data.totalPageCount).toBe('number');
    expect(Array.isArray(result.data.items)).toBe(true);
  });

  test('2. 用户列表接口 - 模糊搜索', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/user/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { username: 'admin' }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data.items)).toBe(true);
  });

  test('3. 用户新增 + 查询 + 删除完整流程', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // 新增用户
    const testUsername = `test_feat005_${Date.now()}`;
    const createResponse = await request.post(`${API_BASE}/api/user/post`, {
      headers,
      data: {
        username: testUsername,
        password: 'Test@123456',
        realName: '测试用户',
        phone: '13800000001',
        department: '测试部门',
        roleId: null,
        status: 1
      }
    });
    expect(createResponse.status()).toBe(200);
    const createResult = await createResponse.json();
    expect(createResult.succeeded).toBe(true);

    // 查询新用户（通过列表搜索）
    const listResponse = await request.get(`${API_BASE}/api/user/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { username: testUsername }
    });
    expect(listResponse.status()).toBe(200);
    const listResult = await listResponse.json();
    expect(listResult.data.items.length).toBeGreaterThanOrEqual(1);
    const createdUser = listResult.data.items.find((u: any) => u.username === testUsername);
    expect(createdUser).toBeDefined();
    expect(createdUser.realName).toBe('测试用户');
    expect(createdUser.department).toBe('测试部门');
    expect(createdUser.status).toBe(1);

    // 通过 ID 获取用户详情
    const getByIdResponse = await request.get(`${API_BASE}/api/user/by-id`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: createdUser.id }
    });
    expect(getByIdResponse.status()).toBe(200);
    const getByIdResult = await getByIdResponse.json();
    expect(getByIdResult.succeeded).toBe(true);
    expect(getByIdResult.data.id).toBe(createdUser.id);
    expect(getByIdResult.data.username).toBe(testUsername);

    // 删除用户
    const deleteResponse = await request.delete(`${API_BASE}/api/user/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: createdUser.id }
    });
    expect(deleteResponse.status()).toBe(200);
    const deleteResult = await deleteResponse.json();
    expect(deleteResult.succeeded).toBe(true);
  });

  test('4. 用户编辑接口', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // 先创建一个用户
    const testUsername = `edit_test_${Date.now()}`;
    await request.post(`${API_BASE}/api/user/post`, {
      headers,
      data: {
        username: testUsername,
        password: 'Test@123456',
        realName: '编辑前',
        phone: '13800000002',
        department: '原部门',
        status: 1
      }
    });

    // 查到用户 ID
    const listRes = await request.get(`${API_BASE}/api/user/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { username: testUsername }
    });
    const user = (await listRes.json()).data.items.find((u: any) => u.username === testUsername);

    // 编辑用户
    const updateResponse = await request.put(`${API_BASE}/api/user/put`, {
      headers,
      data: {
        id: user.id,
        username: testUsername,
        password: '',
        realName: '编辑后',
        phone: '13800000003',
        department: '新部门',
        status: 1
      }
    });
    expect(updateResponse.status()).toBe(200);

    // 验证编辑结果
    const verifyRes = await request.get(`${API_BASE}/api/user/by-id`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: user.id }
    });
    const verifyData = (await verifyRes.json()).data;
    expect(verifyData.realName).toBe('编辑后');
    expect(verifyData.department).toBe('新部门');

    // 清理
    await request.delete(`${API_BASE}/api/user/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: user.id }
    });
  });

  test('5. 重置密码接口', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // 创建用户
    const testUsername = `reset_pwd_${Date.now()}`;
    await request.post(`${API_BASE}/api/user/post`, {
      headers,
      data: {
        username: testUsername,
        password: 'OldPassword123',
        realName: '重置密码测试',
        status: 1
      }
    });

    const listRes = await request.get(`${API_BASE}/api/user/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { username: testUsername }
    });
    const user = (await listRes.json()).data.items.find((u: any) => u.username === testUsername);

    // 重置密码
    const resetResponse = await request.put(`${API_BASE}/api/user/reset-password`, {
      headers,
      data: { id: user.id, newPassword: 'NewPassword456' }
    });
    expect(resetResponse.status()).toBe(200);
    expect((await resetResponse.json()).succeeded).toBe(true);

    // 验证新密码可以登录
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: testUsername, password: 'NewPassword456' }
    });
    expect(loginResponse.status()).toBe(200);

    // 清理
    await request.delete(`${API_BASE}/api/user/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: user.id }
    });
  });

  test('6. 用户接口 - 重复用户名返回错误', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.post(`${API_BASE}/api/user/post`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      data: {
        username: 'admin',
        password: 'Test@123456',
        realName: '重复用户名',
        status: 1
      }
    });
    // Furion wraps exceptions in 200 response with succeeded: false
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('7. 用户接口 - 无 Token 返回 401', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/user/list`);
    expect(response.status()).toBe(401);
  });

  // ─── 角色管理 API ───

  test('8. 角色列表接口 - 返回分页结构', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/role/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { pageNumber: 1, pageSize: 10 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeDefined();
    expect(typeof result.data.totalItemCount).toBe('number');
    expect(Array.isArray(result.data.items)).toBe(true);
  });

  test('9. 角色新增 + 查询 + 删除完整流程', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // 新增角色
    const testCode = `TEST_ROLE_${Date.now()}`;
    const createResponse = await request.post(`${API_BASE}/api/role/post`, {
      headers,
      data: {
        name: '测试角色',
        code: testCode,
        description: 'FEAT-005 测试角色',
        permissionIds: []
      }
    });
    expect(createResponse.status()).toBe(200);
    expect((await createResponse.json()).succeeded).toBe(true);

    // 通过列表搜索
    const listResponse = await request.get(`${API_BASE}/api/role/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { pageNumber: 1, pageSize: 100 }
    });
    const listResult = await listResponse.json();
    const createdRole = listResult.data.items.find((r: any) => r.code === testCode);
    expect(createdRole).toBeDefined();
    expect(createdRole.name).toBe('测试角色');

    // 通过 ID 获取
    const getByIdResponse = await request.get(`${API_BASE}/api/role/by-id`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: createdRole.id }
    });
    expect(getByIdResponse.status()).toBe(200);
    expect((await getByIdResponse.json()).data.code).toBe(testCode);

    // 删除角色
    const deleteResponse = await request.delete(`${API_BASE}/api/role/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: createdRole.id }
    });
    expect(deleteResponse.status()).toBe(200);
  });

  test('10. 角色编辑接口', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // 创建角色
    const testCode = `EDIT_ROLE_${Date.now()}`;
    await request.post(`${API_BASE}/api/role/post`, {
      headers,
      data: { name: '编辑前', code: testCode, description: '', permissionIds: [] }
    });

    const listRes = await request.get(`${API_BASE}/api/role/all`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const role = (await listRes.json()).data.find((r: any) => r.code === testCode);

    // 编辑角色
    const updateResponse = await request.put(`${API_BASE}/api/role/put`, {
      headers,
      data: { id: role.id, name: '编辑后', code: testCode, description: '已更新', permissionIds: [] }
    });
    expect(updateResponse.status()).toBe(200);

    // 验证
    const verifyRes = await request.get(`${API_BASE}/api/role/by-id`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: role.id }
    });
    expect((await verifyRes.json()).data.name).toBe('编辑后');

    // 清理
    await request.delete(`${API_BASE}/api/role/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: role.id }
    });
  });

  test('11. 获取所有角色（不分页）', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/role/all`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    // 至少应有种子数据的角色
    expect(result.data.length).toBeGreaterThanOrEqual(1);
  });

  test('12. 设置角色权限接口', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // 创建角色
    const testCode = `PERM_ROLE_${Date.now()}`;
    await request.post(`${API_BASE}/api/role/post`, {
      headers,
      data: { name: '权限测试角色', code: testCode, description: '', permissionIds: [] }
    });

    const listRes = await request.get(`${API_BASE}/api/role/all`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const role = (await listRes.json()).data.find((r: any) => r.code === testCode);

    // 设置权限（空列表）
    const permResponse = await request.post(`${API_BASE}/api/role/permissions`, {
      headers,
      params: { roleId: role.id },
      data: []
    });
    expect(permResponse.status()).toBe(200);
    expect((await permResponse.json()).succeeded).toBe(true);

    // 清理
    await request.delete(`${API_BASE}/api/role/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: role.id }
    });
  });

  // ─── 权限管理 API ───

  test('13. 权限树接口', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/permission/tree`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    // 验证树形结构字段
    if (result.data.length > 0) {
      const firstItem = result.data[0];
      expect(firstItem.id).toBeDefined();
      expect(firstItem.name).toBeDefined();
      expect(firstItem.code).toBeDefined();
      expect(firstItem.type).toBeDefined();
      expect('children' in firstItem).toBe(true);
    }
  });

  test('14. 获取当前用户权限编码', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/permission/user-codes`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });

  test('15. 权限接口 - 无 Token 返回 401', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/permission/tree`);
    expect(response.status()).toBe(401);
  });
});
