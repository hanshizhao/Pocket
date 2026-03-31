# CMYR ERP 系统重构设计方案

## 1. 项目概述

### 1.1 背景
将老旧的 WinForms ERP 系统（CMYR_ERP）重构为现代化 B/S 架构：
- **后端**: Furion (.NET 8) + SqlSugar ORM
- **前端**: Vue 3 + TDesign
- **数据库**: MySQL 8.0
- **认证**: JWT Token
- **部署**: Docker + GitHub Actions

- **架构**: Monorepo 单仓库结构

### 1.2 目标
- 重构现有 10 个功能模块
- 采用现代化技术栈
- 实现 Docker 容器化部署
- 建立 CI/CD 自动化流程
- 重新设计数据库结构
- 迁移历史数据

### 1.3 系统架构
```
┌──────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                          │                      Pocket.Vue (前端)                     │                      Pocket.Server (后端)                     │
│                          │                      Vue 3 + TDesign                     │                      Furion (.NET 8)                     │
│                          │         TypeScript               │                      SqlSugar ORM                    │
│                          │         Vite + pnpm/yarn                │                      Entity Framework Core               │
│                          │         Axios                    │                      MySQL (阿里云 RDS)               │
│                          │         Pinia                   │                      JWT 认证                    │
│                          │                              │                      Swagger/OpenAPI                   │
│                          │                              │                      GitHub Actions + Docker              │
│                          │                              │                      阿里云服务器                   │
│                          └──────────────────────────────────────────────────────────────────────────────────────────────────────┘
│                                         ┌─► API 请求 ─► JWT 验证 ─► 业务处理 ─► 数据持久化 │
│                                         │   (SPA)                 │   (Docker)                   │
│                                         └─────────────────┘─────────────────┘─────────────────┘
│                                             └─► 数据库 │
└─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

## 2. 功能模块（按优先级）

| 模块 | 优先级 | 复杂度 | 主要功能 |
|------|---------|------|----------|
| 用户认证 | P0 | 高 | 登录、JWT、 权限管理、 密码修改 |
| 报价管理 | P1 | 高 | 多级审核流程（化验室→销售→技术→总经理） |
| 合同管理 | P2 | 高 | 合同录入、查询、审核、 颜色明细管理 |
| 处方管理 | P3 | 高 | 处方录入、查询、修改、 关联报价单 |
| 生产管理 | P4 | 高 | 生产计划、称料记录、生产进度跟踪 |
| 工艺管理 | P5 | 中 | 工艺节点定义、工艺路线管理 |
| 物料管理 | P6 | 低 | 物料基础信息维护、查询 |
| 成本管理 | P7 | 低 | 成本计算、质检入库 |
| 用户管理 | P8 | 低 | 用户注册、权限分配 |
| 机台管理 | P9 | 低 | 机台设备信息维护 |
| 数据报表 | P10 | 最低 | 数据导出、统计报表 |

## 3. 实施阶段

| 阶段 | 内容 | 工期 |
|------|------|------|
| 阶段一 | 基础设施搭建 | 1-2 周 |
| 阶段二 | 核心模块开发 | 3-4 周 |
| 阶段三 | 扩展模块开发 | 2-3 周 |
| 阶段四 | 前端页面开发 | 3-4 周 |
| 阶段五 | 集成与部署 | 1 周 |
| 阶段六 | 数据迁移 | 1-2 周 |

## 4. 数据库设计（核心表）

### 4.1 用户与权限
```sql
-- 用户表
CREATE TABLE sys_users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
    password_hash VARCHAR(255) NOT NULL COMMENT '密码哈希',
    salt VARCHAR(50) NOT NULL COMMENT '密码盐',
    real_name VARCHAR(100) NOT NULL COMMENT '真实姓名',
    email VARCHAR(100) COMMENT '邮箱',
    phone VARCHAR(20) COMMENT '手机号',
    department VARCHAR(50) COMMENT '部门',
    position VARCHAR(50) COMMENT '职位',
    avatar VARCHAR(255) COMMENT '头像URL',
    status TINYINT DEFAULT 1 COMMENT '状态：0-禁用，1-启用',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

```

-- 角色表
CREATE TABLE sys_roles (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    role_name VARCHAR(50) NOT NULL COMMENT '角色名称',
    role_code VARCHAR(50) NOT NULL UNIQUE COMMENT '角色编码',
    description VARCHAR(200) COMMENT '角色描述',
    status TINYINT DEFAULT 1,
    sort_order INT DEFAULT 0 COMMENT '排序',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

-- 权限表
CREATE TABLE sys_permissions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    permission_name VARCHAR(50) NOT NULL COMMENT '权限名称',
    permission_code VARCHAR(50) NOT NULL UNIQUE COMMENT '权限编码',
    resource_path VARCHAR(200) COMMENT '资源路径（如：/api/offers）,
    action VARCHAR(50) COMMENT '操作（如：create, read, update, delete）,
    parent_id BIGINT COMMENT '父级权限ID',
    sort_order INT DEFAULT 0,
    status TINYINT DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

-- 用户角色关联
CREATE TABLE sys_user_roles (
    user_id BIGINT NOT NULL COMMENT '用户ID',
    role_id BIGINT NOT NULL COMMENT '角色ID',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id)
);
```

-- 角色权限关联
CREATE TABLE sys_role_permissions (
    role_id BIGINT NOT NULL COMMENT '角色ID',
    permission_id BIGINT NOT NULL COMMENT '权限ID',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (role_id, permission_id)
);
```

### 4.2 报价管理
```sql
-- 报价单主表
CREATE TABLE biz_offers (
    id VARCHAR(50) PRIMARY KEY COMMENT '报价单ID',
    offer_no VARCHAR(50) NOT NULL COMMENT '报价单号',
    customer_name VARCHAR(200) NOT NULL COMMENT '客户名称',
    light_source VARCHAR(50) COMMENT '光源',
    breadth VARCHAR(50) COMMENT '成品幅宽',
    remark TEXT COMMENT '备注',
    status VARCHAR(20) NOT NULL COMMENT '状态：待化验室报价/化验室报价中/销售报价中/技术审核中/销售审核中/总经理审核中/已通过/已拒绝',
    maker_user_id BIGINT NOT NULL COMMENT '制单人ID',
    maker_user_name VARCHAR(50) COMMENT '制单人姓名',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME ON UPDATE CURRENT_TIMESTAMP
);
```

-- 报价单明细（颜色）
CREATE TABLE biz_offer_items (
    id VARCHAR(50) PRIMARY KEY COMMENT '明细ID',
    offer_id VARCHAR(50) NOT NULL COMMENT '报价单ID',
    color_name VARCHAR(100) NOT NULL COMMENT '颜色名称',
    color_code VARCHAR(50) COMMENT '色号',
    quantity DECIMAL(10,2) COMMENT '数量',
    unit VARCHAR(20) DEFAULT 'kg' COMMENT '单位',
    remark TEXT COMMENT '备注',
    sort_order INT DEFAULT 0 COMMENT '排序',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

-- 报价审核记录
CREATE TABLE biz_offer_comments (
    id VARCHAR(50) PRIMARY KEY COMMENT '评论ID',
    offer_id VARCHAR(50) NOT NULL COMMENT '报价单ID',
    user_id BIGINT NOT NULL COMMENT '审核人ID',
    user_name VARCHAR(50) COMMENT '审核人姓名',
    comment_type VARCHAR(20) COMMENT '评论类型：通过/拒绝',
    comment_content TEXT COMMENT '评论内容',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 4.3 合同管理
```sql
-- 合同主表
CREATE TABLE biz_contracts (
    id VARCHAR(50) PRIMARY KEY COMMENT '合同ID',
    contract_no VARCHAR(50) NOT NULL UNIQUE COMMENT '合同编号',
    customer_order_no VARCHAR(50) COMMENT '客户单号',
    customer_name VARCHAR(200) NOT NULL COMMENT '客户名称',
    spec VARCHAR(200) COMMENT '产品规格',
    status VARCHAR(20) NOT NULL COMMENT '状态：待审核/已审核/已拒绝',
    maker_user_id BIGINT NOT NULL COMMENT '制单人ID',
    maker_user_name VARCHAR(50) COMMENT '制单人姓名',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME on UPDATE CURRENT_TIMESTAMP
);
```

-- 合同颜色明细
CREATE TABLE biz_contract_colors (
    id VARCHAR(50) PRIMARY KEY COMMENT '颜色ID',
    contract_id VARCHAR(50) NOT NULL COMMENT '合同ID',
    color_name VARCHAR(100) NOT NULL COMMENT '颜色名称',
    color_code VARCHAR(50) COMMENT '色号',
    quantity DECIMAL(10,2) COMMENT '数量',
    unit VARCHAR(20) DEFAULT 'kg' COMMENT '单位',
    delivery_date DATE COMMENT '交货期',
    remark TEXT COMMENT '备注',
    sort_order INT DEFAULT 0 COMMENT '排序',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 4.4 处方管理
```sql
-- 处方主表
CREATE TABLE biz_formulas (
    id VARCHAR(50) PRIMARY KEY COMMENT '处方ID',
    formula_no VARCHAR(50) NOT NULL UNIQUE COMMENT '处方编号',
    contract_id VARCHAR(50) COMMENT '合同ID',
    color_id VARCHAR(50) COMMENT '合同颜色ID',
    color_name VARCHAR(100) NOT NULL COMMENT '颜色名称',
    spec VARCHAR(200) COMMENT '产品规格',
    equipment VARCHAR(100) COMMENT '机台',
    speed VARCHAR(50) COMMENT '车速',
    status VARCHAR(20) NOT NULL COMMENT '状态：草稿/已审核/已完成',
    maker_user_id BIGINT NOT NULL COMMENT '制单人ID',
    maker_user_name VARCHAR(50) COMMENT '制单人姓名',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    updated_at DATETIME on UPDATE CURRENT_TIMESTAMP
);
```

-- 处方明细（染料）
CREATE TABLE biz_formula_materials (
    id VARCHAR(50) PRIMARY KEY COMMENT '明细ID',
    formula_id VARCHAR(50) NOT NULL COMMENT '处方ID',
    material_id BIGINT NOT NULL COMMENT '物料ID',
    material_name VARCHAR(100) COMMENT '物料名称',
    material_code VARCHAR(50) COMMENT '物料编码',
    dosage DECIMAL(10,2) COMMENT '用量',
    unit VARCHAR(20) DEFAULT 'g' COMMENT '单位',
    sort_order INT DEFAULT 0 COMMENT '排序',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 4.5 生产管理
```sql
-- 生产计划
CREATE TABLE biz_production_plans (
    id VARCHAR(50) PRIMARY KEY COMMENT '计划ID',
    plan_no VARCHAR(50) NOT NULL UNIQUE COMMENT '计划编号',
    contract_id VARCHAR(50) NOT NULL COMMENT '合同ID',
    color_id VARCHAR(50) NOT NULL COMMENT '合同颜色ID',
    formula_id VARCHAR(50) NOT NULL COMMENT '处方ID',
    plan_date DATE NOT NULL COMMENT '计划日期',
    quantity DECIMAL(10,2) COMMENT '计划数量',
    status VARCHAR(20) NOT NULL COMMENT '状态：待生产/生产中/已完成/已入库',
    maker_user_id BIGINT NOT NULL COMMENT '制单人ID',
    maker_user_name VARCHAR(50) COMMENT '制单人姓名',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

-- 生产进度
CREATE TABLE biz_production_progress (
    id VARCHAR(50) PRIMARY KEY COMMENT '进度ID',
    plan_id VARCHAR(50) NOT NULL COMMENT '计划ID',
    process_node_id BIGINT COMMENT '工艺节点ID',
    status VARCHAR(20) NOT NULL COMMENT '状态：待开始/进行中/已完成',
    start_time DATETIME COMMENT '开始时间',
    end_time DATETIME COMMENT '完成时间',
    operator_id BIGINT COMMENT '操作人ID',
    operator_name VARCHAR(50) COMMENT '操作人姓名',
    quantity DECIMAL(10,2) COMMENT '完成数量',
    remark TEXT COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 4.6 工艺管理
```sql
-- 工艺节点
CREATE TABLE biz_process_nodes (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    node_name VARCHAR(100) NOT NULL COMMENT '节点名称',
    node_code VARCHAR(50) NOT NULL UNIQUE COMMENT '节点编码',
    description VARCHAR(200) COMMENT '节点描述',
    sort_order INT DEFAULT 0 COMMENT '排序',
    status TINYINT DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

-- 工艺路线
CREATE TABLE biz_process_routes (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    route_name VARCHAR(100) NOT NULL COMMENT '路线名称',
    route_code VARCHAR(50) NOT NULL UNIQUE COMMENT '路线编码',
    description VARCHAR(200) COMMENT '路线描述',
    status TINYINT DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

-- 工艺路线节点关联
CREATE TABLE biz_process_route_nodes (
    route_id BIGINT NOT NULL COMMENT '路线ID',
    node_id BIGINT NOT NULL COMMENT '节点ID',
    sort_order INT DEFAULT 0 COMMENT '排序',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 4.7 物料管理
```sql
-- 物料主表
CREATE TABLE biz_materials (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    material_name VARCHAR(100) NOT NULL COMMENT '物料名称',
    material_code VARCHAR(50) NOT NULL UNIQUE COMMENT '物料编码',
    category VARCHAR(50) COMMENT '分类（染料/助剂/坯布等）',
    unit VARCHAR(20) DEFAULT 'kg' COMMENT '单位',
    specification VARCHAR(200) COMMENT '规格说明',
    unit_price DECIMAL(10,2) DEFAULT 0 COMMENT '单价',
    supplier VARCHAR(100) COMMENT '供应商',
    remark TEXT COMMENT '备注',
    status TINYINT DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP on UPDATE CURRENT_TIMESTAMP
);
```

-- 库存表
CREATE TABLE biz_inventory (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    material_id BIGINT NOT NULL COMMENT '物料ID',
    quantity DECIMAL(10,2) DEFAULT 0 COMMENT '库存数量',
    warehouse VARCHAR(50) COMMENT '仓库',
    location VARCHAR(100) COMMENT '库位',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP on UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_material_warehouse (material_id, warehouse)
);
```

-- 入库记录
CREATE TABLE biz_inventory_records (
    id VARCHAR(50) PRIMARY KEY COMMENT '记录ID',
    material_id BIGINT NOT NULL COMMENT '物料ID',
    quantity DECIMAL(10,2) NOT NULL COMMENT '入库数量',
    warehouse VARCHAR(50) COMMENT '仓库',
    batch_no VARCHAR(50) COMMENT '批次号',
    supplier VARCHAR(100) COMMENT '供应商',
    production_plan_id VARCHAR(50) COMMENT '生产计划ID',
    operator_id BIGINT COMMENT '操作人ID',
    remark TEXT COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 4.8 成本管理
```sql
-- 成本表
CREATE TABLE biz_costs (
    id VARCHAR(50) PRIMARY KEY COMMENT '成本ID',
    production_plan_id VARCHAR(50) NOT NULL COMMENT '生产计划ID',
    material_cost DECIMAL(10,2) DEFAULT 0 COMMENT '材料成本',
    labor_cost DECIMAL(10,2) DEFAULT 0 COMMENT '人工成本',
    energy_cost DECIMAL(10,2) DEFAULT 0 COMMENT '能源成本',
    other_cost DECIMAL(10,2) DEFAULT 0 COMMENT '其他成本',
    total_cost DECIMAL(10,2) DEFAULT 0 COMMENT '总成本',
    remark TEXT COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 4.9 机台管理
```sql
-- 机台表
CREATE TABLE biz_equipment (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    equipment_name VARCHAR(100) NOT NULL COMMENT '机台名称',
    equipment_code VARCHAR(50) NOT NULL UNIQUE COMMENT '机台编码',
    equipment_type VARCHAR(50) COMMENT '机台类型',
    status VARCHAR(20) DEFAULT '正常' COMMENT '状态',
    daily_capacity DECIMAL(10,2) COMMENT '日产能',
    remark TEXT COMMENT '备注',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

## 5. API 设计原则

### 5.1 RESTful 规范
- 使用标准 HTTP 方法：GET, POST, PUT, DELETE
- URL 遵循资源命名：`/api/v1/{resource}`
- 响应格式统一：
```json
{
  "code": 200,
  "message": "success",
  "data": { ... },
  "timestamp": "2024-01-01T00:00:00"
}
```

### 5.2 认证机制
- JWT Token 认证
- Token 有效期：24 小时（可配置）
- 刷新 Token 机制
- 权限验证中间件

### 5.3 分页规范
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [...],
    "total": 100,
    "pageNum": 1,
    "pageSize": 10,
    "pages": 10
  },
  "timestamp": "2024-01-01T00:00:00"
}
```

## 6. 前端页面规划

| 页面 | 模块 | 说明 |
|------|------|------|
| /login | 认证 | 登录页面 |
| /dashboard | 首页 | 数据概览 |
| /offers | 报价管理 | 报价列表、详情、审核 |
| /contracts | 合同管理 | 合同列表、详情、审核 |
| /formulas | 处方管理 | 处方列表、详情、编辑 |
| /production | 生产管理 | 计划、进度、称料 |
| /process | 工艺管理 | 节点、路线配置 |
| /materials | 物料管理 | 物料列表、库存 |
| /costs | 成本管理 | 成本统计、入库 |
| /users | 用户管理 | 用户列表、权限配置 |
| /equipment | 机台管理 | 机台列表 |
| /reports | 数据报表 | 报表查看、导出 |

## 7. Docker 部署架构

```dockerfile
# 后端 Dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
COPY . .
ENTRYPOINT ["dotnet", "Pocket.Server.Web.Entry.dll"]
EXPOSE 80
HEALTHCHECK --interval=30s \
    CMD ["curl", "-f", "http://localhost:80/health"] || exit 1"]
ENTRYPOINT ["dotnet", "Pocket.Server.Web.Entry.dll"]

# 前端 Dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
FROM nginx:alpine
COPY --from=/app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

```yamlfile
# docker-compose.yml
version: '3.8'
services:
  backend:
    build: ./Pocket.Server
    ports:
      - "5000:80"
    environment:
      - ASPNETCORE_ENVIRONMENT=Production
      - ConnectionStrings__Default=server=db;database=erp;uid=root;pwd=${DB_PASSWORD}

  frontend:
    build: ./Pocket.Vue
    ports:
      - "80:80"
    depends_on:
      - backend

  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_PASSWORD}
      MYSQL_DATABASE: erp
```

```

## 8. GitHub Actions CI/CD

```yamlfile
name: Build and Deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build-backend:
    runs: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup .NET
        uses: actions/setup-dotnet@v3
        with:
          dotnet-version: '8.0.x'
      - name: Build Backend
        run: dotnet publish ./Pocket.Server -c Release -o ./publish
      - name: Build Docker Image
        uses: docker/build-push-action@v1
        with:
          context: ./Pocket.Server
          push: true
          tags: backend-${{ github.sha }}

  build-frontend:
    runs: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Build Frontend
        run: |
          cd Pocket.Vue
          npm install
          npm run build
      - name: Build Docker Image
        uses: docker/build-push-action@v1
        with:
          context: ./Pocket.Vue
          push: true
          tags: frontend-${{ github.sha }}

  deploy:
    needs: [build-backend, build-frontend]
    runs: ubuntu-latest
    steps:
      - name: Deploy to Server
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SERVER_KEY }}
          script: |
            cd /opt/erp
            docker-compose pull
            docker-compose up -d
```

---

**请确认这个设计方案是否符合您的预期？如果有任何需要调整的地方请告诉我。**
