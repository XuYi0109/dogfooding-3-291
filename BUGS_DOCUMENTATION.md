# Task Management System - Bug Documentation

## 项目概述
本项目是一个全栈任务管理系统，包含：
- **后端**: Spring Boot + H2数据库
- **前端**: React + Vite
- **业务功能**: 任务管理（增删改查、状态管理、搜索过滤）

## 故意植入的BUG总览

### 后端BUG (3个，其中1个深度BUG)

| BUG编号 | 位置 | 类型 | 严重程度 | 描述 |
|---------|------|------|----------|------|
| BE-001 | TaskService.java | 逻辑错误 | 中等 | 任务搜索功能存在SQL注入风险 |
| BE-002 | TaskService.java | 性能问题 | 中等 | 今日到期任务查询效率低下 |
| BE-003 | TaskController.java | 深度BUG | 严重 | CORS配置不完整导致跨域问题 |

### 前端BUG (3个，其中1个深度BUG)

| BUG编号 | 位置 | 类型 | 严重程度 | 描述 |
|---------|------|------|----------|------|
| FE-001 | App.jsx | 逻辑错误 | 中等 | 任务过滤功能状态匹配错误 |
| FE-002 | TaskCard.jsx | 显示问题 | 轻微 | 日期格式化时区处理错误 |
| FE-003 | TaskForm.jsx | 深度BUG | 严重 | 表单数据验证不完整 |

---

## BUG修复详情

### 后端BUG修复

#### BE-001: SQL注入风险修复 - 大小写不敏感参数化查询

**问题描述**: 
`TaskRepository.searchTasks()` 方法使用了JPQL的LIKE查询，需要实现大小写不敏感的搜索，同时保持参数化查询防止SQL注入。

**修复内容**:
- 使用 `LOWER()` 函数将字段和关键字都转为小写进行比较
- 使用 `CONCAT()` 函数动态构建LIKE模式，保持参数化查询

**文件变更**: [TaskRepository.java](file:///c:/Users/Administrator/Desktop/作业/dogfooding-3-291/dogfooding-3-291/backend/src/main/java/com/taskmanager/repository/TaskRepository.java)

**修复前代码**:
```java
@Query("SELECT t FROM Task t WHERE t.title LIKE %:keyword% OR t.description LIKE %:keyword%")
List<Task> searchTasks(@Param("keyword") String keyword);
```

**修复后代码**:
```java
@Query("SELECT t FROM Task t WHERE LOWER(t.title) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', :keyword, '%'))")
List<Task> searchTasks(@Param("keyword") String keyword);
```

**修复解释**: 
- `LOWER()` 函数将数据库字段和搜索关键字都转换为小写，实现大小写不敏感的搜索
- `CONCAT('%', :keyword, '%')` 使用函数拼接通配符，保持参数化查询，防止SQL注入
- 这种方式既保证了搜索的灵活性（大小写不敏感），又确保了查询安全性（参数化）

---

#### BE-002: 今日到期任务查询效率优化

**问题描述**: 
`TaskService.getTasksDueToday()` 方法使用了 `taskRepository.findAll()` 获取所有任务后在内存中过滤，当数据量大时性能极差。

**修复内容**:
- 在 `TaskRepository` 中添加了 `findTasksDueToday` 数据库查询方法
- 修改 `TaskService.getTasksDueToday()` 使用新的数据库查询方法

**文件变更**: 
- [TaskRepository.java](file:///c:/Users/Administrator/Desktop/作业/dogfooding-3-291/dogfooding-3-291/backend/src/main/java/com/taskmanager/repository/TaskRepository.java)
- [TaskService.java](file:///c:/Users/Administrator/Desktop/作业/dogfooding-3-291/dogfooding-3-291/backend/src/main/java/com/taskmanager/service/TaskService.java)

**修复前代码**:
```java
public List<Task> getTasksDueToday() {
    LocalDateTime startOfDay = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0);
    LocalDateTime endOfDay = LocalDateTime.now().withHour(23).withMinute(59).withSecond(59);
    
    return taskRepository.findAll().stream()
        .filter(task -> task.getDueDate() != null && 
                       task.getDueDate().isAfter(startOfDay) && 
                       task.getDueDate().isBefore(endOfDay))
        .toList();
}
```

**修复后代码**:
```java
public List<Task> getTasksDueToday() {
    LocalDateTime startOfDay = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0);
    LocalDateTime endOfDay = LocalDateTime.now().withHour(23).withMinute(59).withSecond(59);
    
    return taskRepository.findTasksDueToday(startOfDay, endOfDay);
}
```

**修复解释**: 
将内存过滤改为数据库查询，利用数据库索引提高查询效率。对于大量数据，数据库查询比内存过滤快几个数量级，且减少了内存占用。

---

#### BE-003: CORS跨域配置修复

**问题描述**: 
`TaskController` 上的 `@CrossOrigin` 注解只配置了 `origins`，缺少 `allowedHeaders` 和 `methods` 配置，可能导致某些跨域请求失败。

**修复内容**:
- 添加 `allowedHeaders = "*"` 允许所有请求头
- 添加 `methods` 配置明确指定允许的HTTP方法

**文件变更**: [TaskController.java](file:///c:/Users/Administrator/Desktop/作业/dogfooding-3-291/dogfooding-3-291/backend/src/main/java/com/taskmanager/controller/TaskController.java)

**修复前代码**:
```java
@CrossOrigin(origins = "http://localhost:3000")
```

**修复后代码**:
```java
@CrossOrigin(origins = "http://localhost:3000", 
             allowedHeaders = "*",
             methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.PATCH})
```

**修复解释**: 
完整的CORS配置需要包含：
- `origins`: 允许的来源域
- `allowedHeaders`: 允许的请求头（如Content-Type, Authorization等）
- `methods`: 允许的HTTP方法

缺少这些配置会导致浏览器在发送复杂请求（如带有自定义头部的请求）时被拒绝。

---

### 前端BUG修复

#### FE-001: 任务过滤状态匹配修复

**问题描述**: 
`App.jsx` 中的 `filteredTasks` 过滤逻辑使用了 `===` 进行状态匹配，但 `task.status` 和 `filterStatus` 可能存在大小写不一致的问题。

**修复内容**:
- 将状态匹配改为不区分大小写的比较

**文件变更**: [App.jsx](file:///c:/Users/Administrator/Desktop/作业/dogfooding-3-291/dogfooding-3-291/frontend/src/App.jsx)

**修复前代码**:
```javascript
const matchesStatus = filterStatus === 'all' || task.status === filterStatus
```

**修复后代码**:
```javascript
const matchesStatus = filterStatus === 'all' || task.status.toLowerCase() === filterStatus.toLowerCase()
```

**修复解释**: 
使用 `toLowerCase()` 进行不区分大小写的比较，确保即使后端返回的状态值大小写与前端过滤值不一致，也能正确匹配。这提高了系统的健壮性。

---

#### FE-002: 日期格式化时区修复 - 使用UTC时区

**问题描述**: 
`TaskCard.jsx` 中的 `formatDate` 函数需要确保显示的时间与后端存储的UTC时间一致，避免时区转换导致的显示偏差。

**修复内容**:
- 使用 `toLocaleDateString` 并添加 `timeZone: 'UTC'` 选项强制使用UTC时区显示

**文件变更**: [TaskCard.jsx](file:///c:/Users/Administrator/Desktop/作业/dogfooding-3-291/dogfooding-3-291/frontend/src/components/TaskCard.jsx)

**修复前代码**:
```javascript
const formatDate = (dateString) => {
  if (!dateString) return 'No due date'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}
```

**修复后代码**:
```javascript
const formatDate = (dateString) => {
  if (!dateString) return 'No due date'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC'
  })
}
```

**修复解释**: 
- 后端通常以UTC格式存储时间
- 添加 `timeZone: 'UTC'` 选项确保 `toLocaleDateString` 使用UTC时区进行格式化，而不是浏览器本地时区
- 这样可以确保显示的时间与后端存储的时间一致，避免时区转换带来的混淆

---

#### FE-003: 表单数据验证完善 - 添加过去时间验证

**问题描述**: 
`TaskForm.jsx` 中的表单验证需要确保截止日期不能是过去的时间。

**修复内容**:
- 添加截止日期与当前时间的比较验证
- 如果截止日期早于当前时间，显示错误提示

**文件变更**: [TaskForm.jsx](file:///c:/Users/Administrator/Desktop/作业/dogfooding-3-291/dogfooding-3-291/frontend/src/components/TaskForm.jsx)

**修复前代码**:
```javascript
if (formData.dueDate) {
  const dueDate = new Date(formData.dueDate)
  if (isNaN(dueDate.getTime())) {
    alert('Invalid due date')
    return
  }
}
```

**修复后代码**:
```javascript
if (formData.dueDate) {
  const dueDate = new Date(formData.dueDate)
  if (isNaN(dueDate.getTime())) {
    alert('Invalid due date')
    return
  }
  const now = new Date()
  if (dueDate < now) {
    alert('Due date cannot be in the past')
    return
  }
}
```

**修复解释**: 
- 在验证日期格式有效后，添加与当前时间的比较
- 如果用户选择的截止日期早于当前时间，阻止表单提交并提示错误
- 这确保了任务的截止日期必须是未来的时间，符合业务逻辑

---

## 修复总结

| BUG编号 | 修复类型 | 修复状态 | 主要改进 |
|---------|----------|----------|----------|
| BE-001 | SQL注入防护 | ✅ 已修复 | 使用LOWER()和CONCAT()实现大小写不敏感的参数化查询 |
| BE-002 | 性能优化 | ✅ 已修复 | 内存过滤改为数据库查询 |
| BE-003 | CORS配置 | ✅ 已修复 | 添加完整跨域配置 |
| FE-001 | 逻辑修复 | ✅ 已修复 | 不区分大小写状态匹配 |
| FE-002 | 时区处理 | ✅ 已修复 | 添加timeZone: 'UTC'强制使用UTC时区显示 |
| FE-003 | 表单验证 | ✅ 已修复 | 添加截止日期不能为过去时间的验证 |

所有BUG已修复完成，系统现在更加安全、高效和稳定。
