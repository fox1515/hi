import { useState, useEffect } from 'react';
import '@/App.css';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import Dashboard from './pages/Dashboard';
import JobsPage from './pages/JobsPage';
import DraftsPage from './pages/DraftsPage';
import ProfilePage from './pages/ProfilePage';
import OutreachPage from './pages/OutreachPage';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function AppContent() {
  const location = useLocation();
  const [stats, setStats] = useState(null);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/analytics`);
      setStats(response.data);
    } catch (e) {
      console.error('Failed to fetch stats:', e);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/jobs', label: 'Jobs', icon: '💼' },
    { path: '/drafts', label: 'Drafts', icon: '✉️' },
    { path: '/outreach', label: 'Outreach', icon: '📤' },
    { path: '/profile', label: 'Profile', icon: '👤' }
  ];

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-container">
            <div className="logo-icon">🎯</div>
            <h1 className="logo-text">Job Radar</h1>
          </div>
          <p className="logo-subtitle">AI-Powered Job Discovery</p>
        </div>

        <nav className="nav-menu">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Quick Stats in Sidebar */}
        {stats && (
          <div className="sidebar-stats">
            <div className="stat-card">
              <div className="stat-value">{stats.verified_jobs}</div>
              <div className="stat-label">Verified Jobs</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats.drafts_pending}</div>
              <div className="stat-label">Pending Drafts</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats.reply_rate}%</div>
              <div className="stat-label">Reply Rate</div>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/drafts" element={<DraftsPage />} />
          <Route path="/outreach" element={<OutreachPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </main>

      <Toaster position="top-right" richColors />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
