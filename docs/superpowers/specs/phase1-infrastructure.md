# P1 基础设施 — 用户管理与认证授权

## 功能范围

- 用户登录/登出
- 用户 CRUD（注册、查询、修改、删除）
- 角色 CRUD（角色定义、分配权限）
- 基于 RBAC 的菜单权限控制
- JWT Token 签发与验证

## 数据模型

### User（用户）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| Username | string | 登录名（唯一） |
| Password | string | 密码（BCrypt 哈希） |
| RealName | string | 真实姓名 |
| Phone | string? | 手机号 |
| Department | string | 部门（业务员/化验室/生产车间/合同审核/管理员） |
| RoleId | long | 关联角色 |
| Status | int | 状态（0启用 1禁用） |
| IsDeleted | bool | 软删除 |
| CreatedBy | long? | 创建人ID |
| CreatedTime | DateTime | 创建时间 |
| UpdatedBy | long? | 修改人ID |
| UpdatedTime | DateTime? | 修改时间 |

### Role（角色）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| Name | string | 角色名 |
| Code | string | 角色编码（ADMIN/SALES/LAB/PRODUCTION/BOSS/TECH） |
| Description | string? | 描述 |
| IsDeleted | bool | 软删除 |
| 审计字段 | | 同上 |

### Permission（权限/菜单）

| 字段 | 类型 | 说明 |
|------|------|------|
| Id | long | 雪花ID，主键 |
| ParentId | long? | 父菜单ID（树形） |
| Name | string | 菜单名称 |
| Code | string | 权限编码（如 offer:create, contract:approve） |
| Type | int | 类型（1目录 2菜单 3按钮） |
| Path | string? | 前端路由路径 |
| Icon | string? | 菜单图标 |
| Sort | int | 排序 |
| IsDeleted | bool | 软删除 |

### RolePermission（角色-权限 多对多）

| 字段 | 类型 | 说明 |
|------|------|------|
| RoleId | long | 角色ID |
| PermissionId | long | 权限ID |

## 认证流程

```
1. 用户提交 用户名 + 密码
2. 后端验证密码（BCrypt.Verify）
3. 签发 JWT（payload: userId, username, roleId）
4. 前端存储 Token，Axios 拦截器自动附加 Authorization header
5. 每次请求后端 JWT Handler 验证 Token，注入用户信息
```

## 权限控制

- **后端**：Furion 的 `[AppAuthorize]` 特性，按权限编码校验
- **前端**：登录后获取用户权限列表，动态生成路由和菜单，按钮级别控制 `v-permission`

## API 设计

```
POST   /api/auth/login              → 登录（返回 JWT Token + 用户信息）
POST   /api/auth/logout             → 登出
GET    /api/auth/get-current-user   → 获取当前登录用户信息 + 权限列表

POST   /api/user/post               → 创建用户
GET    /api/user/get-list           → 用户列表（分页）
GET    /api/user/get-by-id?id=      → 用户详情
PUT    /api/user/put                 → 修改用户
DELETE /api/user/delete?id=          → 删除用户（软删除）
PUT    /api/user/reset-password      → 重置密码

POST   /api/role/post               → 创建角色
GET    /api/role/get-list            → 角色列表
GET    /api/role/get-by-id?id=       → 角色详情（含权限列表）
PUT    /api/role/put                 → 修改角色
DELETE /api/role/delete?id=          → 删除角色（软删除）
PUT    /api/role/permissions          → 设置角色权限

GET    /api/permission/tree          → 获取权限树（全部）
GET    /api/permission/user-codes    → 获取当前用户权限编码列表
```

## 初始种子数据

### 默认角色

| 角色 | 编码 | 权限范围 |
|------|------|----------|
| 管理员 | ADMIN | 全部权限 |
| 业务员 | SALES | 报价创建、合同管理、数据查看 |
| 合同审核 | CONTRACT_REVIEW | 合同审核 |
| 化验室 | LAB | 报价定价、处方管理、物料管理 |
| 生产车间 | PRODUCTION | 生产计划、称料、质检入库 |
| 技术审核 | TECH | 报价技术审核 |
| 总经理 | BOSS | 报价最终审核 |

### 默认管理员

- 用户名：`admin`
- 密码：`admin123`（BCrypt 哈希存储）

### 菜单权限树

```
系统管理（目录）
  ├── 用户管理（菜单）→ /system/user
  │     ├── 新增用户（按钮）user:create
  │     ├── 编辑用户（按钮）user:update
  │     └── 删除用户（按钮）user:delete
  └── 角色管理（菜单）→ /system/role
        ├── 新增角色（按钮）role:create
        ├── 编辑角色（按钮）role:update
        └── 删除角色（按钮）role:delete
主数据（目录）
  ├── 物料管理 → /master/material
  ├── 机台管理 → /master/equipment
  └── 工艺管理 → /master/process
销售管理（目录）
  ├── 报价管理 → /sales/offer
  └── 合同管理 → /sales/contract
生产管理（目录）
  ├── 处方管理 → /production/formula
  ├── 生产计划 → /production/plan
  ├── 称料管理 → /production/weighing
  └── 助剂称量 → /production/weighing-task
质量成本（目录）
  ├── 质检入库 → /quality/warehouse
  ├── 消耗统计 → /quality/consumption
  └── 数据报表 → /quality/dashboard
```

## 前端页面

1. **登录页** — 用户名 + 密码表单
2. **用户管理页** — 用户表格 + 新增/编辑弹窗（含角色选择、部门选择）
3. **角色管理页** — 角色表格 + 新增/编辑弹窗 + 权限树勾选
