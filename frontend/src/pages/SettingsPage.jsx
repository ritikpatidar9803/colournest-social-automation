import React, { useEffect, useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [providers, setProviders] = useState(null);
  const [health, setHealth] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/settings')
      .then((res) => {
        setSettings(res.settings);
        setProviders(res.providers);
      })
      .catch((err) => setError(err.message));
  }, []);

  async function handleSave() {
    setSaving(true);
    setMsg('');
    setError('');
    try {
      const res = await apiRequest('/api/settings', { method: 'PUT', body: settings });
      setSettings(res.settings);
      setMsg('Settings saved successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckPlatforms() {
    setCheckingHealth(true);
    setError('');
    try {
      const res = await apiRequest('/api/settings/health/platforms');
      setHealth(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setCheckingHealth(false);
    }
  }

  if (!settings) return <div className="card">{error || 'Loading settings...'}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {error && <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>{error}</div>}
      {msg && <div className="card" style={{ background: '#dcfce7', color: '#166534' }}>{msg}</div>}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Scheduling & Frequency (IST — Asia/Kolkata)</h3>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <input
              type="checkbox"
              checked={settings.requireManualApproval}
              onChange={(e) => setSettings({ ...settings, requireManualApproval: e.target.checked })}
            />
            Require manual approval before auto-publishing (saves new posts as Draft)
          </label>
        </div>

        <div className="grid-3">
          {['instagram', 'facebook', 'pinterest'].map((p) => {
            const cfg = settings.platforms[p];
            return (
              <div key={p} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong style={{ textTransform: 'capitalize' }}>{p}</strong>
                  <input
                    type="checkbox"
                    checked={cfg.enabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        platforms: { ...settings.platforms, [p]: { ...cfg, enabled: e.target.checked } },
                      })
                    }
                  />
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Posts Per Day</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={5}
                    value={cfg.postsPerDay}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        platforms: { ...settings.platforms, [p]: { ...cfg, postsPerDay: Number(e.target.value) } },
                      })
                    }
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>IST Slots (comma-separated HH:mm)</label>
                  <input
                    className="input"
                    value={(cfg.slotsIST || []).join(', ')}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        platforms: {
                          ...settings.platforms,
                          [p]: { ...cfg, slotsIST: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) },
                        },
                      })
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 16, maxWidth: 420 }}>
          <label style={{ fontSize: 12.5, fontWeight: 600 }}>Default Pinterest Board ID</label>
          <input
            className="input"
            value={settings.pinterestDefaultBoardId || ''}
            onChange={(e) => setSettings({ ...settings, pinterestDefaultBoardId: e.target.value })}
            placeholder="Paste Pinterest Board ID"
          />
        </div>

        <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={handleSave} disabled={saving}>
          <Save size={15} /> {saving ? 'Saving...' : 'Save Schedule Settings'}
        </button>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Official API Connections & Providers</h3>
          <button className="btn" onClick={handleCheckPlatforms} disabled={checkingHealth}>
            <ShieldCheck size={15} /> {checkingHealth ? 'Verifying...' : 'Test Meta & Pinterest APIs'}
          </button>
        </div>

        {providers && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 14 }}>
            <div style={{ padding: 12, background: 'var(--surface-alt)', borderRadius: 10 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>AI Text Provider</div>
              <strong>{providers.ai.provider} ({providers.ai.model})</strong>
              <div style={{ fontSize: 12 }}>{providers.ai.configured ? 'Configured' : 'Missing AI_API_KEY'}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--surface-alt)', borderRadius: 10 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Image Provider</div>
              <strong>{providers.image.provider} ({providers.image.model})</strong>
              <div style={{ fontSize: 12 }}>{providers.image.configured ? 'Configured' : 'Missing IMAGE_API_KEY'}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--surface-alt)', borderRadius: 10 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Public Media Base URL</div>
              <strong style={{ fontSize: 13 }}>{providers.publicBaseUrl}</strong>
              <div style={{ fontSize: 12 }}>ImgBB Backup: {providers.imgbbConfigured ? 'Enabled' : 'Not set'}</div>
            </div>
          </div>
        )}

        {health && (
          <div className="grid-3">
            <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}>
              <strong>Facebook Page</strong>
              <div>Status: {health.meta.facebook.connected ? `Connected (${health.meta.facebook.pageName})` : 'Not Connected'}</div>
              {health.meta.facebook.error && <div style={{ color: '#dc2626', fontSize: 12.5 }}>{health.meta.facebook.error}</div>}
            </div>
            <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}>
              <strong>Instagram Business</strong>
              <div>Status: {health.meta.instagram.connected ? `Connected (@${health.meta.instagram.username})` : 'Not Connected'}</div>
              {health.meta.instagram.error && <div style={{ color: '#dc2626', fontSize: 12.5 }}>{health.meta.instagram.error}</div>}
            </div>
            <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}>
              <strong>Pinterest API v5</strong>
              <div>Status: {health.pinterest.connected ? `Connected (@${health.pinterest.username})` : 'Not Connected'}</div>
              {health.pinterest.boards?.length > 0 && (
                <div style={{ fontSize: 12, marginTop: 6 }}>
                  Boards: {health.pinterest.boards.map((b) => `${b.name} (${b.id})`).join(', ')}
                </div>
              )}
              {health.pinterest.error && <div style={{ color: '#dc2626', fontSize: 12.5 }}>{health.pinterest.error}</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
