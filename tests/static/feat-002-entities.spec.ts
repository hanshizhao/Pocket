/**
 * FEAT-002: 后端实体 — BaseEntity + User/Role/Permission/RolePermission + EF Core 配置 - 静态验证
 * ⚠️ 仅适用于：后端实体、EF Core 配置、基类定义
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

test.describe('FEAT-002: 后端实体与 EF Core 配置', () => {
  const projectRoot = path.join(__dirname, '../../');
  const serverRoot = path.join(projectRoot, 'Pocket.Server');

  // ========== 1. 文件存在检查 ==========

  test('1. BaseEntity 审计基类文件存在', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.Core/Entities/BaseEntity.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    // 继承 Entity<long>
    expect(content).toContain('Entity<long>');
    // 包含审计字段
    expect(content).toContain('CreatedBy');
    expect(content).toContain('UpdatedBy');
    // 是抽象类
    expect(content).toContain('abstract class BaseEntity');
  });

  test('2. User 实体文件存在且字段完整', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.EntityFramework.Core/Entities/User.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    // 继承 BaseEntity
    expect(content).toContain('BaseEntity');
    // 必要字段
    expect(content).toContain('Username');
    expect(content).toContain('Password');
    expect(content).toContain('RealName');
    expect(content).toContain('Phone');
    expect(content).toContain('Department');
    expect(content).toContain('RoleId');
    expect(content).toContain('Status');
    // 导航属性
    expect(content).toContain('public Role Role');
  });

  test('3. Role 实体文件存在且字段完整', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.EntityFramework.Core/Entities/Role.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    expect(content).toContain('BaseEntity');
    expect(content).toContain('Name');
    expect(content).toContain('Code');
    expect(content).toContain('Description');
    expect(content).toContain('RolePermissions');
  });

  test('4. Permission 实体文件存在且字段完整', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.EntityFramework.Core/Entities/Permission.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    expect(content).toContain('BaseEntity');
    expect(content).toContain('ParentId');
    expect(content).toContain('Name');
    expect(content).toContain('Code');
    expect(content).toContain('Type');
    expect(content).toContain('Path');
    expect(content).toContain('Icon');
    expect(content).toContain('Sort');
    // 自引用导航属性
    expect(content).toContain('public Permission Parent');
    expect(content).toContain('List<Permission> Children');
  });

  test('5. RolePermission 多对多实体文件存在（复合键）', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.EntityFramework.Core/Entities/RolePermission.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    // 不继承 BaseEntity（使用复合键，无独立 Id）
    expect(content).not.toContain('BaseEntity');
    expect(content).toContain('RoleId');
    expect(content).toContain('PermissionId');
    expect(content).toContain('public Role Role');
    expect(content).toContain('public Permission Permission');
  });

  // ========== 2. EF Core Fluent API 配置文件检查 ==========

  test('6. UserConfig 配置文件存在且包含关键配置', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.EntityFramework.Core/Configs/UserConfig.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    expect(content).toContain('IEntityTypeConfiguration<User>');
    // 用户名唯一索引
    expect(content).toContain('HasIndex');
    expect(content).toContain('IsUnique');
    // 外键关系
    expect(content).toContain('HasOne');
    expect(content).toContain('HasForeignKey');
  });

  test('7. RoleConfig 配置文件存在且包含关键配置', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.EntityFramework.Core/Configs/RoleConfig.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    expect(content).toContain('IEntityTypeConfiguration<Role>');
    expect(content).toContain('HasIndex');
    expect(content).toContain('IsUnique');
  });

  test('8. PermissionConfig 配置文件存在且包含自引用关系', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.EntityFramework.Core/Configs/PermissionConfig.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    expect(content).toContain('IEntityTypeConfiguration<Permission>');
    // 自引用关系
    expect(content).toContain('HasOne');
    expect(content).toContain('WithMany');
  });

  test('9. RolePermissionConfig 配置文件存在且定义复合键', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.EntityFramework.Core/Configs/RolePermissionConfig.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    expect(content).toContain('IEntityTypeConfiguration<RolePermission>');
    // 复合主键
    expect(content).toContain('HasKey');
    expect(content).toContain('RoleId');
    expect(content).toContain('PermissionId');
  });

  // ========== 3. DefaultDbContext 注册检查 ==========

  test('10. DefaultDbContext 注册 RolePermission 并 ApplyConfigurations', async () => {
    const filePath = path.join(serverRoot, 'Pocket.Server.EntityFramework.Core/DbContexts/DefaultDbContext.cs');
    expect(fs.existsSync(filePath)).toBeTruthy();

    const content = fs.readFileSync(filePath, 'utf-8');
    // DbSet<RolePermission>
    expect(content).toContain('DbSet<RolePermission>');
    // ApplyConfigurationsFromAssembly
    expect(content).toContain('ApplyConfigurationsFromAssembly');
    // OnModelCreating
    expect(content).toContain('OnModelCreating');
  });

  // ========== 4. 构建验证 ==========

  test('11. dotnet build 成功', async () => {
    const output = execSync('dotnet build', {
      cwd: serverRoot,
      stdio: 'pipe',
      encoding: 'utf-8'
    });
    expect(output).toContain('已成功生成');
    expect(output).toContain('0 个错误');
  });
});
