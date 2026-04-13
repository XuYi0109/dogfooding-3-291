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

## BUG修复记录

### BE-001: 任务搜索功能存在SQL注入风险

**问题描述：**
`TaskService.searchTasks()` 方法直接将用户输入的关键词传递给Repository进行查询，原JPQL查询 `WHERE t.title LIKE %:keyword%` 存在以下问题：
1. 未使用参数化查询的正确方式，LIKE通配符 `%` 直接写在SQL中而非通过CONCAT拼接
2. 搜索区分大小写，用户输入"Task"无法匹配"task"
3. 未对输入长度进行限制

**修复方案：**
使用 `LOWER()` 和 `CONCAT()` 函数实现大小写不敏感的参数化查询：
1. 在Repository中使用 `LOWER()` 函数对字段和参数都进行小写转换
2. 使用 `CONCAT('%', :keyword, '%')` 安全地拼接LIKE通配符，避免SQL注入
3. 在Service层限制关键词最大长度为100字符

**修改文件：**
- `backend/src/main/java/com/taskmanager/repository/TaskRepository.java`
- `backend/src/main/java/com/taskmanager/service/TaskService.java`

**修改内容：**

TaskRepository.java 修改：
```java
@Query("SELECT t FROM Task t WHERE LOWER(t.title) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', :keyword, '%'))")
List<Task> searchTasks(@Param("keyword") String keyword);
```

TaskService.java 修改：
```java
public List<Task> searchTasks(String keyword) {
    if (keyword == null || keyword.trim().isEmpty()) {
        return getAllTasks();
    }
    String sanitizedKeyword = keyword.trim();
    if (sanitizedKeyword.length() > 100) {
        sanitizedKeyword = sanitizedKeyword.substring(0, 100);
    }
    return taskRepository.searchTasks(sanitizedKeyword);
}
```

---

### BE-002: 今日到期任务查询效率低下

**问题描述：**
`TaskService.getTasksDueToday()` 方法先通过 `findAll()` 获取所有任务数据，然后在内存中使用Stream API进行过滤。当数据量增大时，会导致：
1. 数据库查询性能下降（全表扫描）
2. 内存占用增加
3. 网络传输开销增大

**修复方案：**
1. 在 `TaskRepository` 中添加数据库级别的查询方法 `findTasksDueToday()`
2. 使用JPQL在数据库层面进行日期范围过滤
3. 修改 `TaskService.getTasksDueToday()` 调用新的Repository方法

**修改文件：**
- `backend/src/main/java/com/taskmanager/repository/TaskRepository.java`
- `backend/src/main/java/com/taskmanager/service/TaskService.java`

**修改内容：**

TaskRepository.java 新增方法：
```java
@Query("SELECT t FROM Task t WHERE t.dueDate >= :startOfDay AND t.dueDate <= :endOfDay")
List<Task> findTasksDueToday(@Param("startOfDay") LocalDateTime startOfDay, @Param("endOfDay") LocalDateTime endOfDay);
```

TaskService.java 修改：
```java
public List<Task> getTasksDueToday() {
    LocalDateTime startOfDay = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0).withNano(0);
    LocalDateTime endOfDay = LocalDateTime.now().withHour(23).withMinute(59).withSecond(59).withNano(999999999);
    return taskRepository.findTasksDueToday(startOfDay, endOfDay);
}
```

---

### BE-003: CORS配置不完整导致跨域问题（深度BUG）

**问题描述：**
原代码仅在Controller类上使用 `@CrossOrigin(origins = "http://localhost:3000")` 注解，存在以下问题：
1. 只允许单一源（localhost:3000），不支持其他开发端口（如Vite默认的5173）
2. 未明确指定允许的HTTP方法
3. 未配置允许的请求头
4. 未配置是否允许携带凭证（credentials）
5. 未配置预检请求缓存时间

**修复方案：**
1. 创建全局CORS配置类 `WebConfig.java`
2. 移除Controller上的 `@CrossOrigin` 注解
3. 配置完整的CORS策略

**修改文件：**
- 新增 `backend/src/main/java/com/taskmanager/config/WebConfig.java`
- 修改 `backend/src/main/java/com/taskmanager/controller/TaskController.java`

**修改内容：**

WebConfig.java（新增）：
```java
package com.taskmanager.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.Arrays;

@Configuration
public class WebConfig {

    @Bean
    public CorsFilter corsFilter() {
        CorsConfiguration config = new CorsConfiguration();
        
        config.setAllowedOrigins(Arrays.asList("http://localhost:3000", "http://localhost:5173"));
        config.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        config.setAllowedHeaders(Arrays.asList("*"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);
        config.setExposedHeaders(Arrays.asList("Authorization", "Content-Type"));
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        
        return new CorsFilter(source);
    }
}
```

TaskController.java：移除 `@CrossOrigin(origins = "http://localhost:3000")` 注解

---

### FE-001: 任务过滤功能状态匹配错误

**问题描述：**
`App.jsx` 中的 `filteredTasks` 过滤逻辑存在空值处理问题：
```javascript
const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                     task.description.toLowerCase().includes(searchTerm.toLowerCase())
```
当 `task.title` 或 `task.description` 为 `null` 或 `undefined` 时，调用 `.toLowerCase()` 会抛出 `TypeError`。

**修复方案：**
在调用字符串方法前添加空值检查，使用默认空字符串作为fallback。

**修改文件：** `frontend/src/App.jsx`

**修改内容：**
```javascript
const filteredTasks = tasks.filter(task => {
  const taskTitle = task.title || ''
  const taskDescription = task.description || ''
  const matchesSearch = taskTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       taskDescription.toLowerCase().includes(searchTerm.toLowerCase())
  const matchesStatus = filterStatus === 'all' || task.status === filterStatus
  return matchesSearch && matchesStatus
})
```

---

### FE-002: 日期格式化时区处理错误

**问题描述：**
`TaskCard.jsx` 中的 `formatDate` 函数存在以下问题：
1. 使用 `toLocaleDateString()` 而非 `toLocaleString()`，导致时间部分显示不正确
2. 未处理无效日期的情况
3. 未指定时区，导致显示的是用户本地时区时间，而后端返回的是无时区信息的LocalDateTime，可能造成时区混乱

**修复方案：**
1. 使用 `toLocaleString()` 替代 `toLocaleDateString()`
2. 添加无效日期检查
3. 使用 `timeZone: 'UTC'` 强制使用UTC时区显示，确保时间显示的一致性
4. 添加 `timeZoneName: 'short'` 显示时区标识

**修改文件：** `frontend/src/components/TaskCard.jsx`

**修改内容：**
```javascript
const formatDate = (dateString) => {
  if (!dateString) return 'No due date'
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return 'Invalid date'
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short'
  })
}
```

---

### FE-003: 表单数据验证不完整（深度BUG）

**问题描述：**
`TaskForm.jsx` 存在严重的表单验证问题：
1. 仅使用 `alert()` 提示错误，用户体验差
2. 只验证标题是否为空，未验证长度限制
3. 未验证描述字段长度
4. 未验证截止日期是否合理（如不能是过去的时间）
5. 未对输入数据进行trim处理
6. 缺少实时错误提示UI

**修复方案：**
1. 添加 `errors` 状态管理表单错误
2. 实现 `validateForm()` 函数进行完整验证
3. 添加标题长度验证（2-100字符）
4. 添加描述长度验证（最大500字符）
5. 添加截止日期合理性验证（创建时不能是过去时间）
6. 对输入数据进行trim处理
7. 在UI中显示错误信息

**修改文件：** `frontend/src/components/TaskForm.jsx`

**修改内容：**

新增errors状态和validateForm函数：
```javascript
const [errors, setErrors] = useState({})

const validateForm = () => {
  const newErrors = {}
  
  if (!formData.title.trim()) {
    newErrors.title = 'Title is required'
  } else if (formData.title.trim().length < 2) {
    newErrors.title = 'Title must be at least 2 characters'
  } else if (formData.title.trim().length > 100) {
    newErrors.title = 'Title must be less than 100 characters'
  }
  
  if (formData.description && formData.description.length > 500) {
    newErrors.description = 'Description must be less than 500 characters'
  }
  
  if (formData.dueDate) {
    const dueDate = new Date(formData.dueDate)
    const now = new Date()
    if (dueDate < now && !task) {
      newErrors.dueDate = 'Due date cannot be in the past'
    }
  }
  
  setErrors(newErrors)
  return Object.keys(newErrors).length === 0
}
```

表单提交时进行验证：
```javascript
const handleSubmit = async (e) => {
  e.preventDefault()
  
  if (!validateForm()) {
    return
  }

  const submitData = {
    ...formData,
    title: formData.title.trim(),
    description: formData.description.trim() || null,
    dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null
  }
  // ...
}
```

UI中显示错误信息：
```jsx
<input
  type="text"
  id="title"
  name="title"
  className={`form-control ${errors.title ? 'error' : ''}`}
  value={formData.title}
  onChange={handleChange}
  placeholder="Enter task title"
/>
{errors.title && <span className="error-message">{errors.title}</span>}
```

---

## 修复总结

| BUG编号 | 状态 | 修复类型 |
|---------|------|----------|
| BE-001 | ✅ 已修复 | LOWER()+CONCAT()参数化查询 |
| BE-002 | ✅ 已修复 | 数据库查询优化 |
| BE-003 | ✅ 已修复 | 全局CORS配置 |
| FE-001 | ✅ 已修复 | 空值检查 |
| FE-002 | ✅ 已修复 | UTC时区显示 |
| FE-003 | ✅ 已修复 | 完整表单验证 |

