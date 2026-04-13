import React, { useState, useEffect } from 'react'
import axios from 'axios'

const Stats = ({ tasks }) => {
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    completionRate: 0
  })

  useEffect(() => {
    calculateStats()
  }, [tasks])

  const calculateStats = () => {
    const totalTasks = tasks.length
    const completedTasks = tasks.filter(task => task.status === 'COMPLETED').length
    const pendingTasks = tasks.filter(task => task.status === 'PENDING').length
    const inProgressTasks = tasks.filter(task => task.status === 'IN_PROGRESS').length
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

    setStats({
      totalTasks,
      completedTasks,
      pendingTasks,
      inProgressTasks,
      completionRate
    })
  }

  return (
    <div className="stats-grid">
      <div className="stat-card">
        <h3>{stats.totalTasks}</h3>
        <p>Total Tasks</p>
      </div>
      
      <div className="stat-card">
        <h3>{stats.completedTasks}</h3>
        <p>Completed</p>
      </div>
      
      <div className="stat-card">
        <h3>{stats.pendingTasks}</h3>
        <p>Pending</p>
      </div>
      
      <div className="stat-card">
        <h3>{stats.inProgressTasks}</h3>
        <p>In Progress</p>
      </div>
      
      <div className="stat-card">
        <h3>{stats.completionRate}%</h3>
        <p>Completion Rate</p>
      </div>
    </div>
  )
}

export default Stats