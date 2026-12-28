import React, { useEffect, useState } from 'react';
import { apiRequest, setToken } from '../api/client.js';

export default function LoginPage({ onLoggedIn }) {
  const [hasAdmin, setHasAdmin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('ColourNest Admin');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest('/api/auth/bootstrap-status')
      .then((res) => setHasAdmin(res.hasAdmin))
      .catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = hasAdmin ? '/api/auth/login' : '/api/auth/register-initial';
      const res = await apiRequest(endpoint, {
        method: 'POST',
        body: hasAdmin ? { email, password } : { email, password, name },
      });
      setToken(res.token);
      onLoggedIn(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'linear-gradient(135deg, #fff1f2 0%, #f0fdfa 100%)' }}>
      <form className="card" onSubmit={handleSubmit} style={{ maxWidth: 420, width: '100%', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="brand-dot">CN</div>
          <div>
            <h2 style={{ margin: 0, fontSize: 20 }}>ColourNest Automation</h2>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {hasAdmin ? 'Sign in to Admin Dashboard' : 'Create Initial Admin Account'}
            </div>
          </div>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 8, fontSize: 13.5 }}>
            {error}
          </div>
        )}

        {!hasAdmin && (
          <div>
            <label style={{ fontSize: 13, fontWeight: 600 }}>Admin Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
        )}

        <div>
          <label style={{ fontSize: 13, fontWeight: 600 }}>Email</label>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@colournest.in" required />
        </div>

        <div>
          <label style={{ fontSize: 13, fontWeight: 600 }}>Password</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
        </div>

        <button className="btn btn-primary" type="submit" disabled={loading} style={{ justifyContent: 'center', padding: 11 }}>
          {loading ? 'Please wait...' : hasAdmin ? 'Sign In' : 'Create Admin & Continue'}
        </button>
      </form>
    </div>
  );
}
