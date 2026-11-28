import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const labels = { pending: 'New request', confirmed: 'Confirmed', cancelled: 'Cancelled' };

export default function TutorDashboard() {
  const [bookings, setBookings] = useState([]);
  const [links, setLinks] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api('/bookings')
      .then((data) => setBookings(data.bookings))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const update = async (id, status) => {
    setError('');
    try { await api(`/bookings/${id}`, { method: 'PATCH', body: { status, meetingLink: links[id] || '' } }); load(); }
    catch (err) { setError(err.message); }
  };

  return (
    <div>
      <div className="section-head"><div><h1>Booking requests</h1><p className="muted">Confirm sessions and share the meeting link.</p></div>
        <Link to="/manage" className="btn btn-primary btn-sm">Manage services & slots</Link></div>
      {error && <div className="alert error">{error}</div>}
      {loading ? <div className="center-state">Loading…</div> : bookings.length === 0 ? (
        <div className="empty-state"><h3>No requests yet</h3><p className="muted">Publish a service and add available slots to get booked.</p>
          <Link to="/manage" className="btn btn-primary">Go to manage</Link></div>
      ) : (
        <div className="booking-list">{bookings.map((b) => (
          <article className="card booking-card" key={b.id}>
            <div className="booking-main">
              <span className={`status status-${b.status}`}>{labels[b.status] || b.status}</span>
              <h3>{b.serviceTitle}</h3>
              <p className="muted">{b.studentName} · {b.date} · {b.timeSlot}</p>
              {b.meetingLink && <a className="meeting-link" href={b.meetingLink} target="_blank" rel="noreferrer">Meeting link →</a>}
            </div>
            <div className="booking-side">
              {b.status !== 'cancelled' && <>
                <input className="mini-input" type="url" placeholder="Meeting URL (optional)"
                  value={links[b.id] ?? b.meetingLink ?? ''}
                  onChange={(e) => setLinks((prev) => ({ ...prev, [b.id]: e.target.value }))} />
                <div className="row-actions">
                  <button className="btn btn-primary btn-sm" onClick={() => update(b.id, 'confirmed')}>Confirm</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => update(b.id, 'cancelled')}>Decline</button>
                </div>
              </>}
            </div>
          </article>
        ))}</div>
      )}
    </div>
  );
}
