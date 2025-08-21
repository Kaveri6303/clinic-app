import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../App.jsx';

function fmt(dt) { return new Date(dt).toLocaleString(); }
function authHeader() {
  const t = localStorage.getItem('token');
  return { headers: { Authorization: `Bearer ${t}` } };
}

export default function Admin() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await axios.get(`${API_URL}/api/all-bookings`, authHeader());
        setRows(res.data);
      } catch (e) {
        setError(e.response?.data?.error?.message || 'Failed to load');
      }
    }
    load();
  }, []);

  return (
    <div>
      <h3>Admin Dashboard</h3>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <table border="1" cellPadding="6">
        <thead>
          <tr>
            <th>ID</th><th>Start</th><th>End</th><th>Patient</th><th>Email</th><th>Created</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id}>
              <td>{r.id}</td>
              <td>{fmt(r.startAt)}</td>
              <td>{fmt(r.endAt)}</td>
              <td>{r.user?.name}</td>
              <td>{r.user?.email}</td>
              <td>{fmt(r.createdAt)}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan="6">No bookings</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
