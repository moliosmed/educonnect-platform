import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const labels = { pending: 'Awaiting confirmation', confirmed: 'Confirmed', cancelled: 'Cancelled' };

export default function StudentDashboard() {
  const [bookings, setBookings] = useState([]);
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

  const cancel = async (id) => {
    setError('');
    try { await api(`/bookings/${id}`, { method: 'DELETE' }); load(); }
    catch (err) { setError(err.message); }
  };

  return (
    <div>
      <div className="section-head"><div><h1>My bookings</h1><p className="muted">Track your sessions and join confirmed calls.</p></div>
        <Link to="/" className="btn btn-primary btn-sm">Book another session</Link></div>
      {error && <div className="alert error">{error}</div>}
      {loading ? <div className="center-state">Loading…</div> : bookings.length === 0 ? (
        <div className="empty-state"><h3>No bookings yet</h3><p className="muted">Browse the catalog and request your first lesson.</p>
          <Link to="/" className="btn btn-primary">Find a tutor</Link></div>
      ) : (
        <div className="booking-list">{bookings.map((b) => (
          <article className="card booking-card" key={b.id}>
            <div className="booking-main">
              <span className={`status status-${b.status}`}>{labels[b.status] || b.status}</span>
              <h3>{b.serviceTitle}</h3>
              <p className="muted">with {b.tutorName} · {b.date} · {b.timeSlot}</p>
              {b.meetingLink && <a className="meeting-link" href={b.meetingLink} target="_blank" rel="noreferrer">Join meeting →</a>}
            </div>
            <div className="booking-side">
              <span className="muted">Booking #{b.id}</span>
              {b.status !== 'cancelled' && <button className="btn btn-ghost btn-sm" onClick={() => cancel(b.id)}>Cancel</button>}
            </div>
          </article>
        ))}</div>
      )}
    </div>
  );
}
