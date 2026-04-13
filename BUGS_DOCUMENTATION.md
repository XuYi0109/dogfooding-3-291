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

## BUG详细说明与解决方案

### 后端BUG详情

#### BE-001: 任务搜索功能SQL注入风险
**位置**: `TaskService.java` - `searchTasks` 方法
**问题描述**: 
```java
@Query("SELECT t FROM Task t WHERE t.title LIKE %:keyword% OR t.description LIKE %:keyword%")
List<Task> searchTasks(@Param("keyword") String keyword);
```
虽然使用了参数化查询，但LIKE模式匹配仍可能被恶意利用。

**解决方案**:
```java
@Query("SELECT t FROM Task t WHERE LOWER(t.title) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', :keyword, '%'))")
List<Task> searchTasks(@Param("keyword") String keyword);
```

#### BE-002: 今日到期任务查询效率低下
**位置**: `TaskService.java` - `getTasksDueToday` 方法
**问题描述**:
```java
return taskRepository.findAll().stream()
    .filter(task -> task.getDueDate() != null && 
                   task.getDueDate().isAfter(startOfDay) && 
                   task.getDueDate().isBefore(endOfDay))
    .toList();
```
此实现会查询所有任务然后在内存中过滤，效率低下。

**解决方案**:
```java
@Query("SELECT t FROM Task t WHERE t.dueDate BETWEEN :startOfDay AND :endOfDay")
List<Task> findTasksDueToday(@Param("startOfDay") LocalDateTime startOfDay, 
                             @Param("endOfDay") LocalDateTime endOfDay);
```

#### BE-003: CORS配置不完整（深度BUG）
**位置**: `TaskController.java` - CORS注解
**问题描述**:
```java
@CrossOrigin(origins = "http://localhost:3000")
```
仅配置了单个源，缺少必要的CORS头信息，可能导致跨域请求失败。

**解决方案**:
```java
@CrossOrigin(origins = "http://localhost:3000", 
           allowedHeaders = "*", 
           methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, 
                     RequestMethod.DELETE, RequestMethod.PATCH})
```
或使用全局CORS配置：
```java
@Configuration
public class CorsConfig {
    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/api/**")
                    .allowedOrigins("http://localhost:3000")
                    .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH")
                    .allowedHeaders("*")
                    .allowCredentials(true);
            }
        };
    }
}
```

### 前端BUG详情

#### FE-001: 任务过滤功能状态匹配错误
**位置**: `App.jsx` - `filteredTasks` 计算
**问题描述**:
```javascript
const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         task.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus
    return matchesSearch && matchesStatus
})
```
当`filterStatus`为`'all'`时，`task.status === 'all'`永远为false。

**解决方案**:
```javascript
const matchesStatus = filterStatus === 'all' || task.status === filterStatus
```

#### FE-002: 日期格式化时区处理错误
**位置**: `TaskCard.jsx` - `formatDate` 函数
**问题描述**:
```javascript
const date = new Date(dateString)
return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
})
```
未处理时区差异，可能导致显示时间不准确。

**解决方案**:
```javascript
const date = new Date(dateString)
return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC'
})
```

#### FE-003: 表单数据验证不完整（深度BUG）
**位置**: `TaskForm.jsx` - 表单提交处理
**问题描述**:
```javascript
const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!formData.title.trim()) {
        alert('Title is required')
        return
    }
    // 缺少其他字段的验证
}
```
缺少对日期格式、字符串长度等关键验证。

**解决方案**:
```javascript
const handleSubmit = async (e) => {
    e.preventDefault()
    
    // 综合验证
    const errors = []
    
    if (!formData.title.trim()) {
        errors.push('Title is required')
    } else if (formData.title.length > 100) {
        errors.push('Title must be less than 100 characters')
    }
    
    if (formData.description && formData.description.length > 500) {
        errors.push('Description must be less than 500 characters')
    }
    
    if (formData.dueDate && new Date(formData.dueDate) < new Date()) {
        errors.push('Due date cannot be in the past')
    }
    
    if (errors.length > 0) {
        alert(errors.join('\n'))
        return
    }
    
    // 提交逻辑...
}
```

## 项目运行指南

### 后端运行
```bash
cd dogfooding-3-291
mvn spring-boot:run
```

### 前端运行
```bash
cd dogfooding-3-291/frontend
npm install
npm run dev
```

### 访问地址
- 前端: http://localhost:3000
- 后端API: http://localhost:8080
- H2数据库控制台: http://localhost:8080/h2-console

## 测试建议

### 后端测试重点
1. 测试搜索功能的安全性
2. 验证CORS配置是否正常工作
3. 测试大量数据时的性能表现

### 前端测试重点
1. 测试表单验证的完整性
2. 验证日期显示的准确性
3. 测试过滤功能的正确性

## 总结
本项目展示了全栈开发中常见的BUG类型，包括安全漏洞、性能问题、用户体验问题等。通过修复这些BUG，可以提升系统的安全性、性能和用户体验。