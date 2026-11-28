import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const ALL_SLOTS = ['08:00-09:00', '09:00-10:00', '10:00-11:00', '11:00-12:00',
  '14:00-15:00', '15:00-16:00', '16:00-17:00', '17:00-18:00',
  '18:00-19:00', '19:00-20:00', '20:00-21:00'];

const emptyService = { title: '', description: '', category: 'Mathematics', level: '', hourlyRateMAD: '' };

export default function ManageServices() {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [form, setForm] = useState(emptyService);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [chosen, setChosen] = useState(['18:00-19:00']);
  const [slots, setSlots] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadServices = () => api(`/services?tutorId=${user.id}`)
    .then((data) => setServices(data.services)).catch((err) => setError(err.message));
  const loadSlots = () => api(`/availability/${user.id}?date=${date}`)
    .then((data) => setSlots(data.slots)).catch((err) => setError(err.message));

  useEffect(() => { loadServices(); }, [user.id]);
  useEffect(() => { if (date) loadSlots(); }, [date, user.id]);

  const createService = async (event) => {
    event.preventDefault(); setError(''); setNotice('');
    try {
      await api('/services', { method: 'POST', body: form });
      setForm(emptyService); setNotice('Service published.'); loadServices();
    } catch (err) { setError(err.message); }
  };

  const removeService = async (id) => {
    setError('');
    try { await api(`/services/${id}`, { method: 'DELETE' }); loadServices(); }
    catch (err) { setError(err.message); }
  };

  const addSlots = async (event) => {
    event.preventDefault(); setError(''); setNotice('');
    try {
      const data = await api('/availability', { method: 'POST', body: { date, timeSlots: chosen } });
      setNotice(`${data.created} new slot(s) added.`); loadSlots();
    } catch (err) { setError(err.message); }
  };

  const removeSlot = async (id) => {
    setError('');
    try { await api(`/availability/${id}`, { method: 'DELETE' }); loadSlots(); }
    catch (err) { setError(err.message); }
  };

  return (
    <div>
      <div className="section-head"><div><h1>Manage your teaching</h1><p className="muted">Publish sessions and open the hours students can book.</p></div></div>
      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <div className="two-col">
        <section className="card panel">
          <h2>Your services</h2>
          {services.length === 0 ? <p className="muted">No services yet — add your first one.</p> : (
            <div className="stack">{services.map((s) => (
              <div className="list-row" key={s.id}>
                <div><strong>{s.title}</strong><small className="muted">{s.category} · {s.hourlyRateMAD} MAD/h</small></div>
                <button className="btn btn-ghost btn-sm" onClick={() => removeService(s.id)}>Remove</button>
              </div>
            ))}</div>
          )}
          <h3 className="subhead">Add a service</h3>
          <form onSubmit={createService} className="stack">
            <label className="field"><span>Title</span><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3} /></label>
            <label className="field"><span>Description</span><textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required minLength={10} /></label>
            <div className="grid-2">
              <label className="field"><span>Category</span><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required /></label>
              <label className="field"><span>Level</span><input value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} placeholder="All levels" /></label>
            </div>
            <label className="field"><span>Hourly rate (MAD)</span><input type="number" min="1" value={form.hourlyRateMAD} onChange={(e) => setForm({ ...form, hourlyRateMAD: e.target.value })} required /></label>
            <button className="btn btn-primary">Publish service</button>
          </form>
        </section>

        <section className="card panel">
          <h2>Available slots</h2>
          <p className="muted">Choose a date, tick the hours you are free, then publish them.</p>
          <form onSubmit={addSlots} className="stack">
            <label className="field"><span>Date</span><input type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} required /></label>
            <div className="slot-grid">
              {ALL_SLOTS.map((slot) => (
                <button type="button" key={slot}
                  className={`slot ${chosen.includes(slot) ? 'slot-active' : ''}`}
                  onClick={() => setChosen((prev) => prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot])}>
                  {slot}
                </button>
              ))}
            </div>
            <button className="btn btn-primary" disabled={!date || chosen.length === 0}>Add slots</button>
          </form>
          <h3 className="subhead">Published for {date}</h3>
          {slots.length === 0 ? <p className="muted">No slots on this date.</p> : (
            <div className="stack">{slots.map((s) => (
              <div className="list-row" key={s.id}>
                <span>{s.timeSlot} {s.isBooked && <span className="status status-confirmed">Booked</span>}</span>
                {!s.isBooked && <button className="btn btn-ghost btn-sm" onClick={() => removeSlot(s.id)}>Remove</button>}
              </div>
            ))}</div>
          )}
        </section>
      </div>
    </div>
  );
}
