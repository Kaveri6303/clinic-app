import React, { useState } from 'react';
import axios from 'axios';
import { API_URL } from '../App.jsx';

export default function Login({ auth }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await axios.post(`${API_URL}/api/login`, { email, password });
      auth.login(res.data.token, res.data.role);
      if (res.data.role === 'ADMIN') window.location.href = '/admin';
      else window.location.href = '/';
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Login failed');
    }
  }
  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: 8 }}>
      <h3>Login</h3>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
      <button type="submit">Login</button>
      <p>Try: patient@example.com / Passw0rd! or admin@example.com / Passw0rd!</p>
    </form>
  );
}
