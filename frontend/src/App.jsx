import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Images,
  CalendarDays,
  Settings,
  ScrollText,
  Pause,
  Play,
  LogOut,
} from 'lucide-react';
import { apiRequest, getToken, setToken } from './api/client.js';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import PostsQueuePage from './pages/PostsQueuePage.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import LogsPage from './pages/LogsPage.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState('dashboard');
  const [isPaused, setIsPaused] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);

  useEffect(() => {
    if (!getToken()) {
      setCheckingAuth(false);
      return;
    }
    Promise.all([apiRequest('/api/auth/me'), apiRequest('/api/settings')])
      .then(([authRes, setRes]) => {
        setUser(authRes.user);
        setIsPaused(Boolean(setRes.settings?.isPaused));
      })
      .catch(() => {
        setToken('');
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  async function handleTogglePause() {
    const res = await apiRequest('/api/settings/toggle-pause', { method: 'POST' });
    setIsPaused(res.isPaused);
    setRefreshSignal((n) => n + 1);
  }

  function handleLogout() {
    setToken('');
    setUser(null);
  }

  if (checkingAuth) {
    return <div style={{ padding: 40, textAlign: 'center' }}>Loading ColourNest Automation...</div>;
  }

  if (!user) {
    return <LoginPage onLoggedIn={(u) => setUser(u)} />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'posts', label: 'Posts & History', icon: Images },
    { id: 'calendar', label: '30-Day Calendar', icon: CalendarDays },
    { id: 'settings', label: 'Schedule & APIs', icon: Settings },
    { id: 'logs', label: 'API Logs', icon: ScrollText },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-box">
          <div className="brand-dot">CN</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>ColourNest</div>
            <div style={{ fontSize: 11.5, color: '#94a3b8' }}>Social Automation</div>
          </div>
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={17} /> {item.label}
            </button>
          );
        })}

        <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button className="nav-btn" onClick={handleLogout} style={{ width: '100%' }}>
            <LogOut size={17} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <strong style={{ fontSize: 16 }}>www.colournest.in</strong>
            <span style={{ marginLeft: 10, fontSize: 13, color: 'var(--text-muted)' }}>
              Signed in as {user.email}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className={`badge ${isPaused ? 'badge-failed' : 'badge-published'}`}>
              {isPaused ? 'Automation Paused' : 'Automation Active'}
            </span>
            <button className={`btn ${isPaused ? 'btn-success' : 'btn-danger'}`} onClick={handleTogglePause}>
              {isPaused ? <><Play size={14} /> Resume Automation</> : <><Pause size={14} /> Pause Automation</>}
            </button>
          </div>
        </header>

        <main className="content">
          {tab === 'dashboard' && <DashboardPage onRefreshSignal={refreshSignal} />}
          {tab === 'posts' && <PostsQueuePage />}
          {tab === 'calendar' && <CalendarPage />}
          {tab === 'settings' && <SettingsPage />}
          {tab === 'logs' && <LogsPage />}
        </main>
      </div>
    </div>
  );
}
