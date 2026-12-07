import React, { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import api from '../api/axios';
import './ManageRoutes.css';

interface Stop {
  _id: string;
  name: string;
  latitude: number;
  longitude: number;
  routeId: { _id: string; name: string };
  stopOrder: number;
}

interface Route {
  _id: string;
  name: string;
}

const ManageStops: React.FC = () => {
  const [stops, setStops] = useState<Stop[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [name, setName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [routeId, setRouteId] = useState('');
  const [stopOrder, setStopOrder] = useState('');

  const fetchData = async () => {
    try {
      const [stopsRes, routesRes] = await Promise.all([
        api.get('/stops'),
        api.get('/routes')
      ]);
      setStops(stopsRes.data);
      setRoutes(routesRes.data);
      if (routesRes.data.length > 0) {
        setRouteId(routesRes.data[0]._id);
      }
    } catch (err) {
      console.error('Error fetching data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateStop = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/stops', {
        name,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        routeId,
        stopOrder: parseInt(stopOrder)
      });
      setName('');
      setLatitude('');
      setLongitude('');
      setStopOrder('');
      fetchData();
    } catch (err) {
      console.error('Error creating stop', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this stop?')) {
      try {
        await api.delete(`/stops/${id}`);
        fetchData();
      } catch (err) {
        console.error('Error deleting stop', err);
      }
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <h1 className="page-title">Manage Stops</h1>
        
        <div className="content-grid">
          <div className="card form-card">
            <h3>Create New Stop</h3>
            <form onSubmit={handleCreateStop}>
              <div className="form-group">
                <label>Stop Name</label>
                <input value={name} onChange={e => setName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Latitude</label>
                <input type="number" step="any" value={latitude} onChange={e => setLatitude(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Longitude</label>
                <input type="number" step="any" value={longitude} onChange={e => setLongitude(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Assign to Route</label>
                <select 
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
                  value={routeId} onChange={e => setRouteId(e.target.value)} required
                >
                  {routes.map(r => <option key={r._id} value={r._id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Stop Order (1, 2, 3...)</label>
                <input type="number" value={stopOrder} onChange={e => setStopOrder(e.target.value)} required />
              </div>
              <button type="submit" className="btn-primary">Save Stop</button>
            </form>
          </div>

          <div className="card table-card">
            <h3>Existing Stops</h3>
            {loading ? <p>Loading stops...</p> : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Route</th>
                    <th>Order</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {stops.length === 0 ? (
                    <tr><td colSpan={4} className="text-center">No stops found</td></tr>
                  ) : (
                    stops.map(stop => (
                      <tr key={stop._id}>
                        <td>{stop.name}</td>
                        <td>{stop.routeId?.name || 'N/A'}</td>
                        <td>{stop.stopOrder}</td>
                        <td>
                          <button className="btn-danger" onClick={() => handleDelete(stop._id)}>Delete</button>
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

export default ManageStops;
