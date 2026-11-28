import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const signOut = () => { logout(); navigate('/'); };

  return (
    <header className="site-header">
      <div className="container nav-inner">
        <Link to="/" className="brand"><span className="brand-mark">E</span> EduConnect</Link>
        <nav className="nav-links">
          <NavLink to="/" end>Find a tutor</NavLink>
          {user?.role === 'student' && <NavLink to="/dashboard">My bookings</NavLink>}
          {user?.role === 'tutor' && <>
            <NavLink to="/dashboard">Requests</NavLink>
            <NavLink to="/manage">Manage</NavLink>
          </>}
        </nav>
        <div className="nav-actions">
          {user ? <>
            <span className="nav-user">{user.fullName}</span>
            <button className="btn btn-ghost btn-sm" onClick={signOut}>Sign out</button>
          </> : <>
            <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
          </>}
        </div>
      </div>
    </header>
  );
}
