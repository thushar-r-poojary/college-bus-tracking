import React, { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import api from '../api/axios';
import './ManageRoutes.css';

interface Bus {
  _id: string;
  busNumber: string;
  registrationNumber: string;
  capacity: number;
  driverId: { _id: string; userId: { name: string } };
  routeId: { _id: string; name: string };
}

interface Driver { _id: string; userId: { name: string } }
interface Route { _id: string; name: string }

const ManageBuses: React.FC = () => {
  const [buses, setBuses] = useState<Bus[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [busNumber, setBusNumber] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [capacity, setCapacity] = useState('50');
  const [driverId, setDriverId] = useState('');
  const [routeId, setRouteId] = useState('');

  const fetchData = async () => {
    try {
      const [busesRes, driversRes, routesRes] = await Promise.all([
        api.get('/buses'),
        api.get('/drivers'),
        api.get('/routes')
      ]);
      setBuses(busesRes.data);
      setDrivers(driversRes.data);
      setRoutes(routesRes.data);
    } catch (err) {
      console.error('Error fetching data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateBus = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/buses', {
        busNumber,
        registrationNumber,
        capacity: parseInt(capacity),
        driverId: driverId || null,
        routeId: routeId || null
      });
      setBusNumber(''); setRegistrationNumber(''); setCapacity('50');
      fetchData();
    } catch (err) {
      console.error('Error creating bus', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this bus?')) {
      try {
        await api.delete(`/buses/${id}`);
        fetchData();
      } catch (err) {
        console.error('Error deleting bus', err);
      }
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <h1 className="page-title">Manage Buses</h1>
        
        <div className="content-grid">
          <div className="card form-card">
            <h3>Add New Bus</h3>
            <form onSubmit={handleCreateBus}>
              <div className="form-group">
                <label>Bus Code/Number (e.g. BUS-01)</label>
                <input value={busNumber} onChange={e => setBusNumber(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Registration Number (e.g. KA-19-1234)</label>
                <input value={registrationNumber} onChange={e => setRegistrationNumber(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Capacity</label>
                <input type="number" value={capacity} onChange={e => setCapacity(e.target.value)} required />
              </div>
              
              <div className="form-group">
                <label>Assign Driver</label>
                <select 
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
                  value={driverId} onChange={e => setDriverId(e.target.value)}
                >
                  <option value="">-- No Driver --</option>
                  {drivers.map(d => <option key={d._id} value={d._id}>{d.userId?.name || 'Unknown'}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label>Assign Route</label>
                <select 
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
                  value={routeId} onChange={e => setRouteId(e.target.value)}
                >
                  <option value="">-- No Route --</option>
                  {routes.map(r => <option key={r._id} value={r._id}>{r.name}</option>)}
                </select>
              </div>

              <button type="submit" className="btn-primary">Save Bus</button>
            </form>
          </div>

          <div className="card table-card">
            <h3>Fleet Overview</h3>
            {loading ? <p>Loading...</p> : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Bus</th>
                    <th>Reg. Number</th>
                    <th>Driver</th>
                    <th>Route</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {buses.length === 0 ? (
                    <tr><td colSpan={5} className="text-center">No buses found</td></tr>
                  ) : (
                    buses.map(bus => (
                      <tr key={bus._id}>
                        <td><strong>{bus.busNumber}</strong></td>
                        <td>{bus.registrationNumber}</td>
                        <td>{bus.driverId?.userId?.name || 'Unassigned'}</td>
                        <td>{bus.routeId?.name || 'Unassigned'}</td>
                        <td>
                          <button className="btn-danger" onClick={() => handleDelete(bus._id)}>Delete</button>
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
    </div>
  );
};

export default ManageBuses;
