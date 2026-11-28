import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './AuthContext.jsx';
import Home from './pages/Home.jsx';
import ServiceDetail from './pages/ServiceDetail.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import TutorDashboard from './pages/TutorDashboard.jsx';
import ManageServices from './pages/ManageServices.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services/:id" element={<ServiceDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={
            <ProtectedRoute roles={['student', 'tutor']}>
              <DashboardSwitch />
            </ProtectedRoute>
          } />
          <Route path="/manage" element={
            <ProtectedRoute roles={['tutor']}><ManageServices /></ProtectedRoute>
          } />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="container">EduConnect · Learn from anywhere · Built as a full-stack portfolio project</div>
      </footer>
    </>
  );
}

function DashboardSwitch() {
  const { user } = useAuth();
  return user?.role === 'tutor' ? <TutorDashboard /> : <StudentDashboard />;
}
