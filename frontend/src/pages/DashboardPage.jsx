import React, { useEffect, useState } from 'react';
import { Sparkles, CheckCircle2, AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../api/client.js';
import PostModal from '../components/PostModal.jsx';

export default function DashboardPage({ onRefreshSignal }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);

  async function loadStats() {
    setLoading(true);
    try {
      const data = await apiRequest('/api/dashboard/stats');
      setStats(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
  }, [onRefreshSignal]);

  async function handleGenerateBatch() {
    setGenerating(true);
    setError('');
    setInfo('');
    try {
      const res = await apiRequest('/api/posts/generate-daily-batch', { method: 'POST' });
      setInfo(`Generated ${res.createdCount || 0} scheduled post(s) for today (${res.dateIST} IST).${res.errors?.length ? ` ${res.errors.length} error(s) — check Logs.` : ''}`);
      await loadStats();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  if (loading && !stats) return <div className="card">Loading dashboard...</div>;
  if (!stats) return <div className="card">{error || 'Unable to load dashboard.'}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>Overview</h2>
          <div style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
            IST Date: {stats.istNow?.dateStr} • {stats.istNow?.timeStr} IST
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn" onClick={loadStats}><RefreshCw size={15} /> Refresh</button>
          <button className="btn btn-primary" onClick={handleGenerateBatch} disabled={generating}>
            <Sparkles size={15} /> {generating ? 'Generating Today’s Posts...' : 'Generate Today’s Batch'}
          </button>
        </div>
      </div>

      {error && <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>{error}</div>}
      {info && <div className="card" style={{ background: '#dcfce7', color: '#166534' }}>{info}</div>}

      <div className="grid-4">
        <div className="card">
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Total Posts Generated</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{stats.totals.generated}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={15} color="#16a34a" /> Total Published
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6, color: '#16a34a' }}>{stats.totals.published}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={15} color="#2563eb" /> Upcoming Scheduled
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6, color: '#2563eb' }}>{stats.totals.scheduled}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={15} color="#dc2626" /> Failed Posts
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6, color: '#dc2626' }}>{stats.totals.failed}</div>
        </div>
      </div>

      <div className="grid-3">
        {['instagram', 'facebook', 'pinterest'].map((p) => {
          const infoP = stats.platforms[p];
          return (
            <div className="card" key={p}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ textTransform: 'capitalize', fontSize: 16 }}>{p} Status</strong>
                <span className={`badge ${infoP.configured ? 'badge-published' : 'badge-failed'}`}>
                  {infoP.configured ? 'API Configured' : 'Needs Credentials'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center', background: 'var(--surface-alt)', padding: 10, borderRadius: 10 }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{infoP.published}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Published</div>
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{infoP.scheduled}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Scheduled</div>
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: infoP.failed ? '#dc2626' : 'inherit' }}>{infoP.failed}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Failed</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Upcoming Scheduled Posts</h3>
          {stats.upcomingPosts.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>No upcoming posts. Click "Generate Today’s Batch" above.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stats.upcomingPosts.map((post) => (
                <div
                  key={post._id}
                  onClick={() => setSelectedPost(post)}
                  style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 10, border: '1px solid var(--border)', borderRadius: 10, cursor: 'pointer' }}
                >
                  {post.images?.[0]?.publicUrl && (
                    <img
                      src={resolveMediaUrl(post.images[0].publicUrl)}
                      alt=""
                      style={{ width: 54, height: 54, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {post.title || post.topic}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {post.platform.toUpperCase()} • {post.scheduledSlotIST ? `${post.scheduledSlotIST} IST` : new Date(post.scheduledFor).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </div>
                  </div>
                  <span className={`badge badge-${post.status}`}>{post.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Recent Failed Posts</h3>
          {stats.recentFailed.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>No failed posts. Everything is healthy.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stats.recentFailed.map((post) => (
                <div
                  key={post._id}
                  onClick={() => setSelectedPost(post)}
                  style={{ padding: 12, border: '1px solid #fecaca', background: '#fef2f2', borderRadius: 10, cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 13.5 }}>
                    <span>{post.platform.toUpperCase()} — {post.title || post.topic}</span>
                    <span>Retries: {post.retryCount}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#991b1b', marginTop: 4 }}>{post.lastError}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedPost && (
        <PostModal
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
          onUpdated={(updated) => {
            setSelectedPost(updated);
            loadStats();
          }}
          onDeleted={() => {
            setSelectedPost(null);
            loadStats();
          }}
        />
      )}
    </div>
  );
}
