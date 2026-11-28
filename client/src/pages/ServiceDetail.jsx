import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api.js';
import BookingForm from '../components/BookingForm.jsx';

export default function ServiceDetail() {
  const { id } = useParams();
  const [service, setService] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api(`/services/${id}`)
      .then((data) => { if (active) setService(data.service); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [id]);

  if (error) return <div className="alert error">{error} <Link to="/">Back to catalog</Link></div>;
  if (!service) return <div className="center-state">Loading session…</div>;

  return (
    <div className="detail-layout">
      <div>
        <Link to="/" className="back-link">← All sessions</Link>
        <div className="detail-head">
          <span className="badge">{service.category}</span>
          {service.level && <span className="badge badge-soft">{service.level}</span>}
        </div>
        <h1>{service.title}</h1>
        <p className="lead">{service.description}</p>
        <div className="info-panel">
          <div className="tutor-line big"><span className="avatar lg">{service.tutorName?.charAt(0)}</span>
            <span><strong>{service.tutorName}</strong><small className="muted">Verified tutor</small></span></div>
          <div className="info-row"><span>Session format</span><strong>Live video call · 60 minutes</strong></div>
          <div className="info-row"><span>Rate</span><strong>{service.hourlyRateMAD} MAD / hour</strong></div>
          <div className="info-row"><span>Payment</span><strong>Arranged directly with the tutor</strong></div>
        </div>
      </div>
      <aside><BookingForm service={service} /></aside>
    </div>
  );
}
