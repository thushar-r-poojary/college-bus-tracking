import React, { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import api from '../api/axios';
import './ManageRoutes.css';

interface Driver {
  _id: string;
  userId: { name: string; email: string; phone: string };
  licenseNumber: string;
}

const ManageDrivers: React.FC = () => {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');

  const fetchDrivers = async () => {
    try {
      const res = await api.get('/drivers');
      setDrivers(res.data);
    } catch (err) {
      console.error('Error fetching drivers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // 1. Create User account with role 'driver'
      const authRes = await api.post('/auth/register', {
        name, email, password, phone, role: 'driver'
      });
      
      const newUserId = authRes.data.user.id;

      // 2. Create Driver profile using that userId
      await api.post('/drivers', {
        userId: newUserId,
        licenseNumber,
        employeeId: 'EMP-' + Math.floor(Math.random() * 90000 + 10000), // Generate unique ID
        licenseExpiry: new Date(new Date().setFullYear(new Date().getFullYear() + 5)).toISOString(), // 5 years from now
      });

      setName(''); setEmail(''); setPassword(''); setPhone(''); setLicenseNumber('');
      fetchDrivers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error creating driver');
      console.error('Error creating driver', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this driver? (User account will remain, only profile deleted)')) {
      try {
        await api.delete(`/drivers/${id}`);
        fetchDrivers();
      } catch (err) {
        console.error('Error deleting driver', err);
      }
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <h1 className="page-title">Manage Drivers</h1>
        
        <div className="content-grid">
          <div className="card form-card">
            <h3>Add New Driver</h3>
            <form onSubmit={handleCreateDriver}>
              <div className="form-group">
                <label>Full Name</label>
                <input value={name} onChange={e => setName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Login Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>License Number</label>
                <input value={licenseNumber} onChange={e => setLicenseNumber(e.target.value)} required />
              </div>
              <button type="submit" className="btn-primary">Save Driver</button>
            </form>
          </div>

          <div className="card table-card">
            <h3>Registered Drivers</h3>
            {loading ? <p>Loading...</p> : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>License</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {drivers.length === 0 ? (
                    <tr><td colSpan={4} className="text-center">No drivers found</td></tr>
                  ) : (
                    drivers.map(driver => (
                      <tr key={driver._id}>
                        <td><strong>{driver.userId?.name}</strong></td>
                        <td>{driver.userId?.email}</td>
                        <td>{driver.licenseNumber}</td>
                        <td>
                          <button className="btn-danger" onClick={() => handleDelete(driver._id)}>Delete</button>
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

export default ManageDrivers;
