# Task Management System - 任务管理系统

## 项目概述
这是一个全栈任务管理系统，采用前后端分离架构：
- **后端**: Spring Boot + H2数据库
- **前端**: React + Vite

## 项目结构
```
dogfooding-3-291/
├── backend/                 # 后端Spring Boot工程
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       │   └── com/taskmanager/
│   │       │       ├── config/          # 配置类
│   │       │       ├── controller/      # REST控制器
│   │       │       ├── entity/          # 实体类
│   │       │       ├── repository/      # 数据访问层
│   │       │       ├── service/         # 业务逻辑层
│   │       │       └── TaskManagerApplication.java
│   │       └── resources/
│   │           └── application.properties
│   └── pom.xml              # Maven配置文件
├── frontend/                # 前端React工程
│   ├── src/
│   │   ├── components/      # React组件
│   │   ├── App.jsx          # 主应用组件
│   │   ├── index.css        # 全局样式
│   │   └── main.jsx         # 入口文件
│   ├── index.html           # HTML模板
│   ├── package.json         # 依赖配置
│   └── vite.config.js       # Vite配置
├── BUGS_DOCUMENTATION.md    # BUG文档
└── README.md                # 项目说明
```

## 运行指南

### 启动后端服务
```bash
# 进入后端目录
cd backend

# 使用Maven启动Spring Boot应用
mvn spring-boot:run
```

### 启动前端服务
```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

### 访问地址
- **前端应用**: http://localhost:3000
- **后端API**: http://localhost:8080
- **H2数据库控制台**: http://localhost:8080/h2-console

## 功能特性
- ✅ 任务增删改查操作
- ✅ 优先级和状态管理
- ✅ 搜索和过滤功能
- ✅ 任务统计面板
- ✅ 响应式设计
- ✅ 实时数据更新

## 技术栈

### 后端
- **框架**: Spring Boot 3.2.0
- **数据库**: H2 (内存数据库)
- **ORM**: Spring Data JPA
- **构建工具**: Maven
- **Java版本**: 17

### 前端
- **框架**: React 18.2.0
- **构建工具**: Vite 4.4.0
- **HTTP客户端**: Axios
- **包管理**: npm

## BUG文档
详细的项目BUG分析和解决方案请参考 [BUGS_DOCUMENTATION.md](./BUGS_DOCUMENTATION.md)