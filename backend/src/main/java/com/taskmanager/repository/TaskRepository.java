package com.taskmanager.repository;

import com.taskmanager.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByStatus(Task.Status status);
    List<Task> findByPriority(Task.Priority priority);
    
    @Query("SELECT t FROM Task t WHERE t.dueDate < :currentDate AND t.status != 'COMPLETED'")
    List<Task> findOverdueTasks(@Param("currentDate") LocalDateTime currentDate);
    
    @Query("SELECT t FROM Task t WHERE LOWER(t.title) LIKE CONCAT('%', LOWER(:keyword), '%') OR LOWER(t.description) LIKE CONCAT('%', LOWER(:keyword), '%')")
    List<Task> searchTasks(@Param("keyword") String keyword);
    
    @Query("SELECT t FROM Task t WHERE t.dueDate BETWEEN :startOfDay AND :endOfDay")
    List<Task> findTasksDueToday(@Param("startOfDay") LocalDateTime startOfDay, @Param("endOfDay") LocalDateTime endOfDay);
}