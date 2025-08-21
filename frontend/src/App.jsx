import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Patient from './pages/Patient.jsx';
import Admin from './pages/Admin.jsx';

function useAuth() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role'));
  const navigate = useNavigate();

  const login = (t, r) => { localStorage.setItem('token', t); localStorage.setItem('role', r); setToken(t); setRole(r); };
  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('role'); setToken(null); setRole(null); navigate('/login'); };

  return { token, role, login, logout };
}

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export default function App() {
  const auth = useAuth();

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 16, fontFamily: 'system-ui, Arial' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Clinic App</h2>
        <nav style={{ display: 'flex', gap: 12 }}>
          {!auth.token && <Link to="/login">Login</Link>}
          {!auth.token && <Link to="/register">Register</Link>}
          {auth.token && auth.role === 'PATIENT' && <Link to="/">Patient</Link>}
          {auth.token && auth.role === 'ADMIN' && <Link to="/admin">Admin</Link>}
          {auth.token && <button onClick={auth.logout}>Logout</button>}
        </nav>
      </header>
      <Routes>
        <Route path="/" element={<Patient auth={auth} />} />
        <Route path="/login" element={<Login auth={auth} />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin" element={<Admin auth={auth} />} />
      </Routes>
    </div>
  );
}
