import React from 'react'

const TaskCard = ({ task, onEdit, onDelete, onComplete }) => {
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

  const getPriorityClass = (priority) => {
    switch (priority) {
      case 'HIGH': return 'priority-high'
      case 'MEDIUM': return 'priority-medium'
      case 'LOW': return 'priority-low'
      default: return 'priority-medium'
    }
  }

  const getStatusClass = (status) => {
    switch (status) {
      case 'PENDING': return 'status-pending'
      case 'IN_PROGRESS': return 'status-in-progress'
      case 'COMPLETED': return 'status-completed'
      default: return 'status-pending'
    }
  }

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      onDelete(task.id)
    }
  }

  const handleComplete = () => {
    if (task.status !== 'COMPLETED') {
      onComplete(task.id)
    }
  }

  return (
    <div className="task-card">
      <div className="task-header">
        <div>
          <h3 className="task-title">{task.title}</h3>
          <span className={`priority-badge ${getPriorityClass(task.priority)}`}>
            {task.priority}
          </span>
        </div>
        <span className={`status-badge ${getStatusClass(task.status)}`}>
          {task.status.replace('_', ' ')}
        </span>
      </div>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      <div className="task-meta">
        <span>Due: {formatDate(task.dueDate)}</span>
        <span>Created: {formatDate(task.createdAt)}</span>
      </div>

      <div className="task-actions">
        {task.status !== 'COMPLETED' && (
          <button 
            className="btn btn-primary btn-small"
            onClick={handleComplete}
          >
            Mark Complete
          </button>
        )}
        
        <button 
          className="btn btn-secondary btn-small"
          onClick={() => onEdit(task)}
        >
          Edit
        </button>
        
        <button 
          className="btn btn-danger btn-small"
          onClick={handleDelete}
        >
          Delete
        </button>
      </div>
    </div>
  )
}

export default TaskCard