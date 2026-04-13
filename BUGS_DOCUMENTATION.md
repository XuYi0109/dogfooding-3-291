# Task Management System - Bug Documentation

## 项目概述
本项目是一个全栈任务管理系统，包含：
- **后端**: Spring Boot + H2数据库
- **前端**: React + Vite
- **业务功能**: 任务管理（增删改查、状态管理、搜索过滤）

## 故意植入的BUG总览

### 后端BUG (3个，其中1个深度BUG)

| BUG编号 | 位置 | 类型 | 严重程度 | 描述 | 修复状态 |
|---------|------|------|----------|------|----------|
| BE-001 | TaskRepository.java | 逻辑错误 | 中等 | 任务搜索功能存在SQL注入风险 | ✅ 已修复 |
| BE-002 | TaskService.java | 性能问题 | 中等 | 今日到期任务查询效率低下 | ✅ 已修复 |
| BE-003 | TaskController.java | 深度BUG | 严重 | CORS配置不完整导致跨域问题 | ✅ 已修复 |

### 前端BUG (3个，其中1个深度BUG)

| BUG编号 | 位置 | 类型 | 严重程度 | 描述 | 修复状态 |
|---------|------|------|----------|------|----------|
| FE-001 | App.jsx | 逻辑错误 | 中等 | 任务过滤功能状态匹配错误 | ✅ 已修复 |
| FE-002 | TaskCard.jsx | 显示问题 | 轻微 | 日期格式化时区处理错误 | ✅ 已修复 |
| FE-003 | TaskForm.jsx | 深度BUG | 严重 | 表单数据验证不完整 | ✅ 已修复 |

---

## BUG修复详情

### 后端BUG修复

#### BE-001: SQL注入风险修复
**文件**: `backend/src/main/java/com/taskmanager/repository/TaskRepository.java`

**问题描述**:
原代码使用 `LIKE %:keyword%` 字符串拼接方式构建JPQL查询，在某些JPA实现中可能导致SQL注入风险。

**修复方案**:
1. 使用JPA标准的`CONCAT`函数替代字符串拼接防止SQL注入
2. 使用`LOWER()`函数实现大小写不敏感搜索

```java
// 修复前（SQL注入风险 + 大小写敏感）
@Query("SELECT t FROM Task t WHERE t.title LIKE %:keyword% OR t.description LIKE %:keyword%")

// 修复后（安全 + 大小写不敏感）
@Query("SELECT t FROM Task t WHERE LOWER(t.title) LIKE CONCAT('%', LOWER(:keyword), '%') OR LOWER(t.description) LIKE CONCAT('%', LOWER(:keyword), '%')")
```

**修复原理**:
1. **SQL注入防护**: 使用参数化查询函数`CONCAT()`确保keyword始终作为查询参数处理，而不是直接拼接到SQL语句中
2. **大小写不敏感**: 通过`LOWER()`函数同时转换数据库字段和搜索关键词为小写，实现不区分大小写的搜索，与前端搜索行为保持一致

---

#### BE-002: 今日到期任务查询效率优化
**文件**: `backend/src/main/java/com/taskmanager/service/TaskService.java`
**关联文件**: `TaskRepository.java`

**问题描述**:
原代码先查询所有任务，然后在Java Stream中进行内存过滤，当数据量大时性能极差：
```java
// 性能极差的实现方式
return taskRepository.findAll().stream()
    .filter(task -> task.getDueDate() != null && ...)
    .toList();
```

**修复方案**:
1. 在Repository中新增数据库级查询方法：
```java
@Query("SELECT t FROM Task t WHERE t.dueDate BETWEEN :startOfDay AND :endOfDay")
List<Task> findTasksDueToday(@Param("startOfDay") LocalDateTime startOfDay, 
                             @Param("endOfDay") LocalDateTime endOfDay);
```

2. Service层直接调用数据库查询：
```java
return taskRepository.findTasksDueToday(startOfDay, endOfDay);
```

**性能提升**:
- 修复前：O(n)全表扫描 + 内存过滤
- 修复后：O(log n)数据库索引查询 + 直接返回结果

---

#### BE-003: CORS跨域配置完整化
**文件**: `backend/src/main/java/com/taskmanager/config/CorsConfig.java`
**关联文件**: `TaskController.java`

**问题描述**:
仅在Controller上使用`@CrossOrigin(origins = "http://localhost:3000")`注解存在以下缺陷：
1. 未配置允许的HTTP方法（缺少PATCH, OPTIONS等）
2. 未配置允许的请求头
3. 不支持Credentials
4. 缺少`127.0.0.1`同源支持

**修复方案**:
创建全局CORS配置类，进行完整配置：
```java
registry.addMapping("/api/**")
        .allowedOrigins("http://localhost:3000", "http://127.0.0.1:3000")
        .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
        .allowedHeaders("*")
        .allowCredentials(true)
        .maxAge(3600);
```

同时移除Controller上的重复`@CrossOrigin`注解，实现统一的跨域配置。

---

### 前端BUG修复

#### FE-001: 任务过滤状态匹配修复
**文件**: `frontend/src/App.jsx`

**问题描述**:
原过滤逻辑使用严格相等比较：
```javascript
const matchesStatus = filterStatus === 'all' || task.status === filterStatus
```
存在问题：
1. 未处理`task.status`为null/undefined的边界情况
2. 未处理大小写不一致的问题
3. 未使用可选链可能导致运行时错误

**修复方案**:
```javascript
const taskStatus = task.status ? task.status.toUpperCase() : ''
const matchesStatus = filterStatus === 'all' || taskStatus === filterStatus.toUpperCase()
```

关键改进：
- 添加null/undefined安全检查
- 统一转为大写进行比较，确保大小写不敏感
- 搜索字段使用可选链`?.`增强健壮性

---

#### FE-002: 日期格式化时区修复
**文件**: `frontend/src/components/TaskCard.jsx`

**问题描述**:
`toLocaleDateString()`默认使用用户本地时区，导致后端存储的UTC日期显示不一致，跨时区用户看到不同时间。

**修复方案**:
显式指定UTC时区：
```javascript
return date.toLocaleDateString('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC'  // 新增：强制使用UTC时区显示
})
```

**修复效果**:
确保所有用户无论在哪个时区，看到的日期时间都与后端存储的时间一致。

---

#### FE-003: 表单验证完整化
**文件**: `frontend/src/components/TaskForm.jsx`

**问题描述**:
原代码仅验证title非空，缺少：
1. 标题最小/最大长度限制
2. 描述最大长度限制
3. 优先级枚举值合法性验证
4. 状态枚举值合法性验证
5. 日期格式有效性验证
6. 输入内容自动trim处理

**修复方案**:
新增完整的`validateForm()`验证函数，验证项包括：
- 标题必填，2-200字符
- 描述最大2000字符
- 优先级只能是 LOW/MEDIUM/HIGH
- 状态只能是 PENDING/IN_PROGRESS/COMPLETED
- 到期日期格式合法
- 提交前自动trim用户输入

---

## 修复总结

所有6个BUG均已修复完成：
- ✅ 后端安全与性能问题全部解决
- ✅ 前端健壮性和用户体验大幅提升
- ✅ 新增的代码均遵循项目原有架构风格

