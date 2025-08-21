import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../App.jsx';

function fmt(dt) { return new Date(dt).toLocaleString(); }

function authHeader() {
  const t = localStorage.getItem('token');
  return { headers: { Authorization: `Bearer ${t}` } };
}

export default function Patient() {
  const [slots, setSlots] = useState([]);
  const [mine, setMine] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const today = new Date();
      const from = today.toISOString().slice(0,10);
      const to = new Date(today.getTime() + 6*24*60*60*1000).toISOString().slice(0,10);
      const res = await axios.get(`${API_URL}/api/slots?from=${from}&to=${to}`);
      setSlots(res.data);
      if (localStorage.getItem('token')) {
        const mineRes = await axios.get(`${API_URL}/api/my-bookings`, authHeader());
        setMine(mineRes.data);
      }
    } catch (e) {
      setError(e.response?.data?.error?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  async function book(id) {
    setError('');
    try {
      await axios.post(`${API_URL}/api/book`, { slotId: id }, authHeader());
      await load();
      alert('Booked!');
    } catch (e) {
      setError(e.response?.data?.error?.message || 'Booking failed');
    }
  }

  useEffect(() => { load(); }, []);

  const loggedIn = !!localStorage.getItem('token');

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <h3>Patient Dashboard</h3>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {!loggedIn && <div>Please <a href="/login">login</a> to book.</div>}
      <section>
        <h4>Available slots (next 7 days, UTC)</h4>
        {loading ? <div>Loading...</div> :
          <ul>
            {slots.map(s => (
              <li key={s.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span>{fmt(s.startAt)} → {fmt(s.endAt)}</span>
                {loggedIn && <button onClick={() => book(s.id)}>Book</button>}
              </li>
            ))}
            {slots.length === 0 && <li>No slots available</li>}
          </ul>
        }
      </section>
      <section>
        <h4>My Bookings</h4>
        <ul>
          {mine.map(b => (
            <li key={b.id}>{fmt(b.startAt)} → {fmt(b.endAt)} (#{b.id})</li>
          ))}
          {mine.length === 0 && <li>None yet</li>}
        </ul>
      </section>
    </div>
  );
}
