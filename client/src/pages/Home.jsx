import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import ServiceCard from '../components/ServiceCard.jsx';

export default function Home() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    if (maxPrice) params.set('maxPrice', maxPrice);
    setLoading(true);
    api(`/services?${params.toString()}`)
      .then((data) => { if (active) setServices(data.services); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [q, category, maxPrice]);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Remote learning, real progress</span>
          <h1>Find the right tutor.<br /><em>Learn from anywhere.</em></h1>
          <p>Mathematics, languages, programming and exam prep — browse verified tutors, pick an open hour and meet online. No commuting, no paperwork.</p>
          <div className="hero-actions">
            <a href="#catalog" className="btn btn-primary">Browse tutors</a>
            <Link to="/register?role=tutor" className="btn btn-light">Become a tutor</Link>
          </div>
          <div className="hero-stats">
            <span><strong>100%</strong> online</span><span><strong>4</strong> live sessions</span><span><strong>MAD</strong> transparent pricing</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orb orb-one" /><div className="orb orb-two" />
          <div className="mini-card mc-one"><span>Mathematics</span><strong>120 MAD/h</strong></div>
          <div className="mini-card mc-two"><span>18:00 – 19:00</span><strong>Slot confirmed ✓</strong></div>
        </div>
      </section>

      <section id="catalog" className="catalog">
        <div className="section-head">
          <div><h2>Explore sessions</h2><p className="muted">Search by subject, tutor or price.</p></div>
          <span className="result-count">{loading ? '…' : services.length} results</span>
        </div>
        <div className="filters">
          <label className="field">
            <span>Search</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Maths, French, React, tutor name…" />
          </label>
          <label className="field">
            <span>Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All subjects</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Physics">Physics</option>
              <option value="Languages">Languages</option>
              <option value="Programming">Programming</option>
            </select>
          </label>
          <label className="field">
            <span>Max price (MAD/h)</span>
            <input type="number" min="1" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Any price" />
          </label>
        </div>
        {error && <div className="alert error">{error}</div>}
        {loading ? <div className="center-state">Loading sessions…</div>
          : services.length === 0 ? (
            <div className="empty-state"><h3>No sessions found</h3><p className="muted">Try a different search or clear the filters.</p>
              <button className="btn btn-ghost" onClick={() => { setQ(''); setCategory(''); setMaxPrice(''); }}>Clear filters</button></div>
          ) : (
            <div className="card-grid">{services.map((s) => <ServiceCard key={s.id} service={s} />)}</div>
          )}
      </section>
    </>
  );
}
