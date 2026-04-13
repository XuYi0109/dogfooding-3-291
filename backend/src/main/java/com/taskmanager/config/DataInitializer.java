package com.taskmanager.config;

import com.taskmanager.entity.Task;
import com.taskmanager.repository.TaskRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class DataInitializer implements CommandLineRunner {
    
    @Autowired
    private TaskRepository taskRepository;
    
    @Override
    public void run(String... args) throws Exception {
        if (taskRepository.count() == 0) {
            Task task1 = new Task(
                "Complete project documentation",
                "Write comprehensive documentation for the task management system",
                Task.Priority.HIGH,
                Task.Status.IN_PROGRESS,
                LocalDateTime.now().plusDays(3)
            );
            
            Task task2 = new Task(
                "Fix authentication bug",
                "Investigate and fix the user authentication issue",
                Task.Priority.HIGH,
                Task.Status.PENDING,
                LocalDateTime.now().plusDays(1)
            );
            
            Task task3 = new Task(
                "Update dependencies",
                "Update all project dependencies to latest versions",
                Task.Priority.MEDIUM,
                Task.Status.COMPLETED,
                LocalDateTime.now().minusDays(2)
            );
            
            Task task4 = new Task(
                "Design new UI components",
                "Create wireframes for the new dashboard interface",
                Task.Priority.MEDIUM,
                Task.Status.PENDING,
                LocalDateTime.now().plusDays(7)
            );
            
            Task task5 = new Task(
                "Performance optimization",
                "Optimize database queries and improve application performance",
                Task.Priority.LOW,
                Task.Status.IN_PROGRESS,
                LocalDateTime.now().plusDays(14)
            );
            
            taskRepository.save(task1);
            taskRepository.save(task2);
            taskRepository.save(task3);
            taskRepository.save(task4);
            taskRepository.save(task5);
            
            System.out.println("Sample tasks initialized successfully");
        }
    }
}