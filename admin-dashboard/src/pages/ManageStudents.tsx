import React, { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import api from '../api/axios';
import './ManageRoutes.css';

interface Student {
  _id: string;
  userId: { name: string; email: string; phone: string };
  enrollmentNumber: string;
  department: string;
  assignedBusId: { busNumber: string } | null;
}

interface Bus { _id: string; busNumber: string; }

const ManageStudents: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [enrollmentNumber, setEnrollmentNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [assignedBusId, setAssignedBusId] = useState('');

  const fetchData = async () => {
    try {
      const [studentsRes, busesRes] = await Promise.all([
        api.get('/students'),
        api.get('/buses')
      ]);
      setStudents(studentsRes.data);
      setBuses(busesRes.data);
    } catch (err) {
      console.error('Error fetching data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // 1. Create User account with role 'student'
      const authRes = await api.post('/auth/register', {
        name, email, password, phone, role: 'student'
      });
      
      const newUserId = authRes.data.user.id;

      // 2. Create Student profile using that userId
      await api.post('/students', {
        userId: newUserId,
        enrollmentNumber,
        department,
        assignedBusId: assignedBusId || null
      });

      setName(''); setEmail(''); setPassword(''); setPhone(''); 
      setEnrollmentNumber(''); setDepartment(''); setAssignedBusId('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error creating student');
      console.error('Error creating student', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this student profile? (User account remains)')) {
      try {
        await api.delete(`/students/${id}`);
        fetchData();
      } catch (err) {
        console.error('Error deleting student', err);
      }
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <h1 className="page-title">Manage Students</h1>
        
        <div className="content-grid">
          <div className="card form-card">
            <h3>Register New Student</h3>
            <form onSubmit={handleCreateStudent}>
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
                <label>Enrollment Number</label>
                <input value={enrollmentNumber} onChange={e => setEnrollmentNumber(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Department (e.g. MCA, BTech)</label>
                <input value={department} onChange={e => setDepartment(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Assign Bus (Optional)</label>
                <select 
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
                  value={assignedBusId} onChange={e => setAssignedBusId(e.target.value)}
                >
                  <option value="">-- No Bus --</option>
                  {buses.map(b => <option key={b._id} value={b._id}>{b.busNumber}</option>)}
                </select>
              </div>
              <button type="submit" className="btn-primary">Register Student</button>
            </form>
          </div>

          <div className="card table-card">
            <h3>Registered Students</h3>
            {loading ? <p>Loading...</p> : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Enrollment No.</th>
                    <th>Dept</th>
                    <th>Assigned Bus</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.length === 0 ? (
                    <tr><td colSpan={5} className="text-center">No students found</td></tr>
                  ) : (
                    students.map(student => (
                      <tr key={student._id}>
                        <td><strong>{student.userId?.name}</strong></td>
                        <td>{student.enrollmentNumber}</td>
                        <td>{student.department}</td>
                        <td>{student.assignedBusId?.busNumber || 'None'}</td>
                        <td>
                          <button className="btn-danger" onClick={() => handleDelete(student._id)}>Delete</button>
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

export default ManageStudents;
