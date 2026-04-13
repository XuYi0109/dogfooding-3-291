import React, { useState, useEffect } from 'react'
import axios from 'axios'
import TaskCard from './components/TaskCard'
import TaskForm from './components/TaskForm'
import Stats from './components/Stats'

const API_BASE_URL = 'http://localhost:8080/api/tasks'

function App() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')

  useEffect(() => {
    fetchTasks()
  }, [])

  const fetchTasks = async () => {
    try {
      setLoading(true)
      const response = await axios.get(API_BASE_URL)
      setTasks(response.data)
      setError('')
    } catch (err) {
      setError('Failed to fetch tasks')
      console.error('Error fetching tasks:', err)
    } finally {
      setLoading(false)
    }
  }

  const createTask = async (taskData) => {
    try {
      const response = await axios.post(API_BASE_URL, taskData)
      setTasks([...tasks, response.data])
      setShowForm(false)
      setError('')
      return true
    } catch (err) {
      setError('Failed to create task')
      console.error('Error creating task:', err)
      return false
    }
  }

  const updateTask = async (id, taskData) => {
    try {
      const response = await axios.put(`${API_BASE_URL}/${id}`, taskData)
      setTasks(tasks.map(task => task.id === id ? response.data : task))
      setEditingTask(null)
      setShowForm(false)
      setError('')
      return true
    } catch (err) {
      setError('Failed to update task')
      console.error('Error updating task:', err)
      return false
    }
  }

  const deleteTask = async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/${id}`)
      setTasks(tasks.filter(task => task.id !== id))
      setError('')
    } catch (err) {
      setError('Failed to delete task')
      console.error('Error deleting task:', err)
    }
  }

  const completeTask = async (id) => {
    try {
      const response = await axios.patch(`${API_BASE_URL}/${id}/complete`)
      setTasks(tasks.map(task => task.id === id ? response.data : task))
      setError('')
    } catch (err) {
      setError('Failed to complete task')
      console.error('Error completing task:', err)
    }
  }

  const handleEdit = (task) => {
    setEditingTask(task)
    setShowForm(true)
  }

  const handleFormSubmit = async (taskData) => {
    if (editingTask) {
      return await updateTask(editingTask.id, taskData)
    } else {
      return await createTask(taskData)
    }
  }

  const handleFormCancel = () => {
    setShowForm(false)
    setEditingTask(null)
  }

  const filteredTasks = tasks.filter(task => {
    const taskTitle = task.title || ''
    const taskDescription = task.description || ''
    const matchesSearch = taskTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         taskDescription.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus
    return matchesSearch && matchesStatus
  })

  if (loading) {
    return (
      <div className="loading">
        <h2>Loading tasks...</h2>
      </div>
    )
  }

  return (
    <div>
      <header className="header">
        <div className="container">
          <h1>Task Manager</h1>
          <p>Manage your tasks efficiently</p>
        </div>
      </header>

      <div className="container">
        {error && (
          <div className="error">
            {error}
            <button onClick={() => setError('')} style={{float: 'right', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer'}}>
              ×
            </button>
          </div>
        )}

        <Stats tasks={tasks} />

        <div className="controls">
          <button 
            className="btn btn-primary"
            onClick={() => setShowForm(true)}
          >
            Add New Task
          </button>
          
          <input
            type="text"
            className="search-input"
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          
          <select 
            className="select-control"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{width: '200px'}}
          >
            <option value="all">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>
          
          <button 
            className="btn btn-secondary"
            onClick={fetchTasks}
          >
            Refresh
          </button>
        </div>

        <div className="tasks-grid">
          {filteredTasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={handleEdit}
              onDelete={deleteTask}
              onComplete={completeTask}
            />
          ))}
        </div>

        {filteredTasks.length === 0 && !loading && (
          <div style={{textAlign: 'center', padding: '3rem', color: '#718096'}}>
            <h3>No tasks found</h3>
            <p>Try adjusting your search or create a new task</p>
          </div>
        )}

        {showForm && (
          <TaskForm
            task={editingTask}
            onSubmit={handleFormSubmit}
            onCancel={handleFormCancel}
          />
        )}
      </div>
    </div>
  )
}

export default App