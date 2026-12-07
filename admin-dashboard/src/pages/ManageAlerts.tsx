import React, { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import api from '../api/axios';
import { io, Socket } from 'socket.io-client';
import './ManageRoutes.css';

interface EmergencyAlert {
  _id: string;
  driverId: { userId: { name: string; phone: string } };
  busId: { busNumber: string };
  latitude: number;
  longitude: number;
  status: string;
  createdAt: string;
}

const ManageAlerts: React.FC = () => {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      const res = await api.get('/emergencies');
      setAlerts(res.data);
    } catch (err) {
      console.error('Error fetching alerts', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    
    // Live WebSocket connection for incoming alerts
    const socket: Socket = io('http://localhost:5001', {
      auth: { token: localStorage.getItem('token') }
    });

    socket.on('connect', () => {
      socket.emit('admin:joinRoom');
    });

    socket.on('bus:emergency', () => {
      // Refresh list to pull complete data when an emergency happens
      fetchAlerts();
      alert('🚨 EMERGENCY TRIGGERED BY A BUS 🚨');
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const resolveAlert = async (id: string) => {
    try {
      await api.put(`/emergencies/${id}`, { status: 'RESOLVED' });
      fetchAlerts();
    } catch (err) {
      console.error('Error resolving alert', err);
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <h1 className="page-title">Emergency Alerts</h1>
        
        <div className="card" style={{ padding: '2rem' }}>
          {loading ? <p>Loading alerts...</p> : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Driver Name & Phone</th>
                  <th>Bus Number</th>
                  <th>Location (Lat/Lng)</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {alerts.length === 0 ? (
                  <tr><td colSpan={6} className="text-center">No emergencies recorded</td></tr>
                ) : (
                  alerts.map(alert => (
                    <tr key={alert._id} style={{ backgroundColor: alert.status === 'ACTIVE' ? '#fff0f0' : 'transparent' }}>
                      <td>{new Date(alert.createdAt).toLocaleString()}</td>
                      <td>{alert.driverId?.userId?.name}<br/>{alert.driverId?.userId?.phone}</td>
                      <td><strong>{alert.busId?.busNumber}</strong></td>
                      <td>{alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)}</td>
                      <td>
                        <span style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: '0.25rem',
                          fontWeight: 600,
                          fontSize: '0.8rem',
                          backgroundColor: alert.status === 'ACTIVE' ? '#fee2e2' : '#dcfce3',
                          color: alert.status === 'ACTIVE' ? '#dc2626' : '#16a34a'
                        }}>
                          {alert.status}
                        </span>
                      </td>
                      <td>
                        {alert.status === 'ACTIVE' && (
                          <button 
                            className="btn-primary" 
                            style={{ backgroundColor: '#16a34a', padding: '0.5rem 1rem' }}
                            onClick={() => resolveAlert(alert._id)}
                          >
                            Mark Resolved
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageAlerts;
