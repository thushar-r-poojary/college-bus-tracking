import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import './Sidebar.css';

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  
  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <h2>BusTrack Admin</h2>
      </div>
      <nav className="sidebar-nav">
        <NavLink to="/dashboard" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          Dashboard
        </NavLink>
        <NavLink to="/buses" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          Manage Buses
        </NavLink>
        <NavLink to="/drivers" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          Manage Drivers
        </NavLink>
        <NavLink to="/students" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          Manage Students
        </NavLink>
        <NavLink to="/routes" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          Manage Routes
        </NavLink>
        <NavLink to="/alerts" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          Emergency Alerts
        </NavLink>
      </nav>
      <div className="sidebar-footer">
        <button onClick={handleLogout} className="logout-button">Logout</button>
      </div>
    </div>
  );
};

export default Sidebar;
