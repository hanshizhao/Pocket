/**
 * FEAT-003: 后端 DTO — 认证和用户管理数据传输对象 - 静态验证
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-003: 后端 DTO — 认证和用户管理数据传输对象', () => {
  const projectRoot = path.join(__dirname, '../../');
  const serverPath = path.join(projectRoot, 'Pocket.Server');
  const appPath = path.join(serverPath, 'Pocket.Server.Application');

  test('1. 检查 Auth DTO 文件存在', async () => {
    const files = [
      'Auth/Dtos/LoginInput.cs',
      'Auth/Dtos/LoginOutput.cs',
    ];
    files.forEach(file => {
      const fullPath = path.join(appPath, file);
      expect(fs.existsSync(fullPath)).toBeTruthy();
    });
  });

  test('2. 检查 User DTO 文件存在', async () => {
    const files = [
      'User/Dtos/UserInput.cs',
      'User/Dtos/UserOutput.cs',
      'User/Dtos/UserQueryInput.cs',
    ];
    files.forEach(file => {
      const fullPath = path.join(appPath, file);
      expect(fs.existsSync(fullPath)).toBeTruthy();
    });
  });

  test('3. 检查 Role DTO 文件存在', async () => {
    const files = [
      'Role/Dtos/RoleInput.cs',
      'Role/Dtos/RoleOutput.cs',
    ];
    files.forEach(file => {
      const fullPath = path.join(appPath, file);
      expect(fs.existsSync(fullPath)).toBeTruthy();
    });
  });

  test('4. 检查 Permission DTO 文件存在', async () => {
    const fullPath = path.join(appPath, 'Permission/Dtos/PermissionOutput.cs');
    expect(fs.existsSync(fullPath)).toBeTruthy();
  });

  test('5. 验证 LoginInput DTO 结构', async () => {
    const content = fs.readFileSync(path.join(appPath, 'Auth/Dtos/LoginInput.cs'), 'utf-8');
    expect(content).toContain('class LoginInput');
    expect(content).toContain('Username');
    expect(content).toContain('Password');
  });

  test('6. 验证 LoginOutput DTO 结构', async () => {
    const content = fs.readFileSync(path.join(appPath, 'Auth/Dtos/LoginOutput.cs'), 'utf-8');
    expect(content).toContain('class LoginOutput');
    expect(content).toContain('Token');
    expect(content).toContain('UserId');
    expect(content).toContain('Username');
    expect(content).toContain('RealName');
    expect(content).toContain('Department');
    expect(content).toContain('RoleCode');
  });

  test('7. 验证 UserOutput DTO 结构', async () => {
    const content = fs.readFileSync(path.join(appPath, 'User/Dtos/UserOutput.cs'), 'utf-8');
    expect(content).toContain('class UserOutput');
    expect(content).toContain('Id');
    expect(content).toContain('Username');
    expect(content).toContain('RealName');
    expect(content).toContain('Phone');
    expect(content).toContain('Department');
    expect(content).toContain('RoleId');
    expect(content).toContain('RoleName');
    expect(content).toContain('Status');
    expect(content).toContain('CreatedTime');
  });

  test('8. 验证 UserQueryInput DTO 包含分页参数', async () => {
    const content = fs.readFileSync(path.join(appPath, 'User/Dtos/UserQueryInput.cs'), 'utf-8');
    expect(content).toContain('class UserQueryInput');
    expect(content).toContain('PageNumber');
    expect(content).toContain('PageSize');
  });

  test('9. 验证 RoleInput DTO 包含 PermissionIds', async () => {
    const content = fs.readFileSync(path.join(appPath, 'Role/Dtos/RoleInput.cs'), 'utf-8');
    expect(content).toContain('class RoleInput');
    expect(content).toContain('PermissionIds');
  });

  test('10. 验证 PermissionOutput DTO 包含 Children 树形结构', async () => {
    const content = fs.readFileSync(path.join(appPath, 'Permission/Dtos/PermissionOutput.cs'), 'utf-8');
    expect(content).toContain('class PermissionOutput');
    expect(content).toContain('Children');
    expect(content).toContain('List<PermissionOutput>');
  });

  test('11. 验证构建成功', async () => {
    const result = execSync('dotnet build', { cwd: serverPath, stdio: 'pipe', encoding: 'utf-8' });
    expect(result).toContain('已成功生成');
    expect(result).toContain('0 个错误');
  });
});
