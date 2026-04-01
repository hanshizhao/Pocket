/**
 * FEAT-003: 后端 DTO - 静态验证
 * ⚠️ 仅适用于：后端 DTO、类型定义
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-003: 后端 DTO', () => {
  const projectRoot = path.join(__dirname, '../../');
  const serverPath = path.join(projectRoot, 'Pocket.Server');

  const dtoFiles = [
    'Pocket.Server.Application/Auth/Dtos/LoginInput.cs',
    'Pocket.Server.Application/Auth/Dtos/LoginOutput.cs',
    'Pocket.Server.Application/User/Dtos/UserInput.cs',
    'Pocket.Server.Application/User/Dtos/UserOutput.cs',
    'Pocket.Server.Application/User/Dtos/UserQueryInput.cs',
    'Pocket.Server.Application/Role/Dtos/RoleInput.cs',
    'Pocket.Server.Application/Role/Dtos/RoleOutput.cs',
    'Pocket.Server.Application/Permission/Dtos/PermissionOutput.cs',
  ];

  test('1. 检查所有 DTO 文件存在', async () => {
    dtoFiles.forEach(file => {
      const fullPath = path.join(serverPath, file);
      expect(fs.existsSync(fullPath)).toBeTruthy(`Missing DTO file: ${file}`);
    });
  });

  test('2. 检查 LoginOutput 关键字段', async () => {
    const content = fs.readFileSync(path.join(serverPath, 'Pocket.Server.Application/Auth/Dtos/LoginOutput.cs'), 'utf-8');
    expect(content).toContain('Token');
    expect(content).toContain('UserId');
    expect(content).toContain('Username');
    expect(content).toContain('RealName');
    expect(content).toContain('RoleCode');
  });

  test('3. 检查 PermissionOutput 树结构', async () => {
    const content = fs.readFileSync(path.join(serverPath, 'Pocket.Server.Application/Permission/Dtos/PermissionOutput.cs'), 'utf-8');
    expect(content).toContain('Children');
    expect(content).toContain('ParentId');
  });

  test('4. 验证后端编译成功', async () => {
    execSync('dotnet build', { cwd: serverPath, stdio: 'pipe' });
  });
});
