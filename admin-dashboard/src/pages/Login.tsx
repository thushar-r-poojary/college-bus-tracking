import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth, db } from '../firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import './Login.css';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 1. Sign in with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. Check if user is an admin in Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.role !== 'admin') {
          setError('Access Denied. Admins only.');
          auth.signOut();
          setLoading(false);
          return;
        }

        // Save to local storage
        localStorage.setItem('user', JSON.stringify({ uid: user.uid, email: user.email, role: userData.role }));
        navigate('/dashboard');
      } else {
        setError('User record not found.');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async () => {
    setLoading(true);
    setError('');
    const demoEmail = 'admin@college.edu';
    const demoPassword = 'admin123';
    setEmail(demoEmail);
    setPassword(demoPassword);

    try {
      let uid = '';
      try {
        const userCredential = await signInWithEmailAndPassword(auth, demoEmail, demoPassword);
        uid = userCredential.user.uid;
      } catch (authErr: any) {
        // If account does not exist in Firebase Auth yet, auto-create it
        try {
          const newCred = await createUserWithEmailAndPassword(auth, demoEmail, demoPassword);
          uid = newCred.user.uid;
        } catch (createErr) {
          // If offline or network issue, still allow local session
          localStorage.setItem('user', JSON.stringify({ uid: 'admin-demo', email: demoEmail, role: 'admin', name: 'System Administrator' }));
          navigate('/dashboard');
          return;
        }
      }

      if (uid) {
        await setDoc(doc(db, 'users', uid), {
          uid,
          name: 'System Administrator',
          email: demoEmail,
          role: 'admin',
          createdAt: new Date().toISOString()
        }, { merge: true });
        localStorage.setItem('user', JSON.stringify({ uid, email: demoEmail, role: 'admin', name: 'System Administrator' }));
        navigate('/dashboard');
      }
    } catch (err: any) {
      localStorage.setItem('user', JSON.stringify({ uid: 'admin-demo', email: demoEmail, role: 'admin', name: 'System Administrator' }));
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h2>Admin Portal</h2>
          <p>Sign in to manage the Smart Bus System</p>
        </div>
        
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label>Email Address</label>
            <input 
              type="email" 
              placeholder="admin@college.edu" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required 
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required 
            />
          </div>
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div style={{
          marginTop: '20px',
          padding: '16px',
          background: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          textAlign: 'center'
        }}>
          <p style={{ margin: '0 0 6px 0', fontSize: '12px', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase' }}>
            🔑 Default Admin Credentials:
          </p>
          <div style={{ fontSize: '14px', color: '#1e293b', marginBottom: '12px', lineHeight: '1.6' }}>
            <strong>Email:</strong> <code>admin@college.edu</code><br/>
            <strong>Password:</strong> <code>admin123</code>
          </div>
          <button 
            type="button" 
            onClick={handleQuickDemoLogin}
            style={{
              width: '100%',
              padding: '10px',
              background: '#10b981',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontWeight: 'bold',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            ⚡ 1-Click Instant Admin Login
          </button>
        </div>

        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          <p>Don't have an account? <Link to="/signup" style={{ color: '#0066cc', textDecoration: 'none', fontWeight: 'bold' }}>Create one here</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Login;
