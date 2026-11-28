import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useNavigate, Link } from 'react-router-dom';

export default function BookingForm({ service }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [slots, setSlots] = useState([]);
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    api(`/availability/${service.tutorId}`)
      .then((data) => setSlots(data.slots))
      .catch((err) => setError(err.message));
  }, [service.tutorId]);

  const dates = useMemo(() => [...new Set(slots.map((s) => s.date))], [slots]);
  const daySlots = slots.filter((s) => s.date === date);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/bookings', { method: 'POST', body: { serviceId: service.id, date, timeSlot } });
      setDone(true);
      setTimeout(() => navigate('/dashboard'), 900);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="booking-box">
        <h3>Book this session</h3>
        <p className="muted">You need an account to book a lesson.</p>
        <Link to="/register" className="btn btn-primary">Create a student account</Link>
      </div>
    );
  }
  if (user.role !== 'student') {
    return <div className="booking-box"><h3>Book this session</h3><p className="muted">Switch to a student account to book a lesson.</p></div>;
  }
  if (done) return <div className="booking-box success-box"><h3>Request sent ✓</h3><p className="muted">The tutor will confirm your session shortly.</p></div>;

  return (
    <form className="booking-box" onSubmit={submit}>
      <h3>Book a live session</h3>
      <p className="muted">Pick a day, then an available hour. Slots are first come, first served.</p>
      <label className="field">
        <span>Date</span>
        <select value={date} onChange={(e) => { setDate(e.target.value); setTimeSlot(''); }} required>
          <option value="">Choose a date…</option>
          {dates.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </label>
      <div className="field">
        <span>Available hours</span>
        {!date && <p className="hint">Select a date first.</p>}
        <div className="slot-grid">
          {daySlots.map((s) => (
            <button type="button" key={s.id} disabled={s.isBooked}
              className={`slot ${timeSlot === s.timeSlot ? 'slot-active' : ''}`}
              onClick={() => setTimeSlot(s.timeSlot)}>
              {s.timeSlot}{s.isBooked ? ' · taken' : ''}
            </button>
          ))}
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      <button className="btn btn-primary btn-block" type="submit" disabled={busy || !date || !timeSlot}>
        {busy ? 'Sending…' : 'Request this slot'}
      </button>
    </form>
  );
}
