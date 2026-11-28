import { Link } from 'react-router-dom';

export default function ServiceCard({ service }) {
  return (
    <article className="card service-card">
      <div className="card-top">
        <span className="badge">{service.category}</span>
        <span className="price"><strong>{service.hourlyRateMAD}</strong> MAD/h</span>
      </div>
      <h3>{service.title}</h3>
      <p className="muted clamp">{service.description}</p>
      <div className="card-foot">
        <span className="tutor-line"><span className="avatar">{service.tutorName?.charAt(0) || 'T'}</span>{service.tutorName}</span>
        <Link to={`/services/${service.id}`} className="btn btn-primary btn-sm">View slots →</Link>
      </div>
    </article>
  );
}
