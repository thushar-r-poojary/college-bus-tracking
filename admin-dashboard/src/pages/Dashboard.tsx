import React, { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import LiveMap from '../components/LiveMap';
import './Dashboard.css';
import api from '../api/axios';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    totalBuses: 0,
    totalDrivers: 0,
    totalStudents: 0,
    activeTrips: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [buses, drivers, students, trips] = await Promise.all([
          api.get('/buses'),
          api.get('/drivers'),
          api.get('/students'),
          api.get('/trips')
        ]);
        
        setStats({
          totalBuses: buses.data.length,
          totalDrivers: drivers.data.length,
          totalStudents: students.data.length,
          activeTrips: trips.data.filter((t: any) => t.status === 'ACTIVE').length,
        });
      } catch (err) {
        console.error('Failed to fetch stats', err);
      }
    };
    
    fetchStats();
  }, []);

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <h1 className="page-title">Dashboard Overview</h1>
        
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Buses</h3>
            <div className="stat-value">{stats.totalBuses}</div>
          </div>
          <div className="stat-card">
            <h3>Total Drivers</h3>
            <div className="stat-value">{stats.totalDrivers}</div>
          </div>
          <div className="stat-card">
            <h3>Registered Students</h3>
            <div className="stat-value">{stats.totalStudents}</div>
          </div>
          <div className="stat-card">
            <h3>Active Trips</h3>
            <div className="stat-value highlight">{stats.activeTrips}</div>
          </div>
        </div>

        <div className="dashboard-sections">
          <div className="section-card">
            <h3>Live Map View</h3>
            <LiveMap />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
