import React, { useEffect, useState } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../api/client.js';
import PostModal from '../components/PostModal.jsx';

export default function PostsQueuePage() {
  const [posts, setPosts] = useState([]);
  const [platform, setPlatform] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [genPlatform, setGenPlatform] = useState('all');
  const [genFormat, setGenFormat] = useState('single');
  const [error, setError] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);

  async function loadPosts() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (platform) params.set('platform', platform);
      if (status) params.set('status', status);
      const res = await apiRequest(`/api/posts?${params.toString()}`);
      setPosts(res.posts || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, [platform, status]);

  async function handleGenerateSingle() {
    setCreating(true);
    setError('');
    try {
      if (genPlatform === 'all') {
        const res = await apiRequest('/api/posts/generate-multi', {
          method: 'POST',
          body: {
            platforms: ['instagram', 'facebook', 'pinterest'],
            requireManualApproval: true,
          },
        });
        if (res.posts?.length) {
          setPosts((prev) => [...res.posts, ...prev]);
          setSelectedPost(res.posts[0]);
        }
        if (res.errors?.length) {
          setError(res.errors.map((e) => `${e.platform}: ${e.error}`).join(' | '));
        }
      } else {
        const res = await apiRequest('/api/posts/generate-single', {
          method: 'POST',
          body: {
            platform: genPlatform,
            format: genPlatform === 'pinterest' ? 'pin' : genFormat,
            requireManualApproval: true,
          },
        });
        setPosts((prev) => [res.post, ...prev]);
        setSelectedPost(res.post);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select className="select" style={{ width: 160 }} value={platform} onChange={(e) => setPlatform(e.target.value)}>
            <option value="">All Platforms</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="pinterest">Pinterest</option>
          </select>
          <select className="select" style={{ width: 160 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="approved">Approved</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
            <option value="failed">Failed</option>
          </select>
          <button className="btn" onClick={loadPosts}><RefreshCw size={14} /> Refresh</button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="select" style={{ width: 210 }} value={genPlatform} onChange={(e) => setGenPlatform(e.target.value)}>
            <option value="all">All Enabled (IG + FB + Pin)</option>
            <option value="instagram">Instagram Only</option>
            <option value="facebook">Facebook Only</option>
            <option value="pinterest">Pinterest Only</option>
          </select>
          {genPlatform === 'instagram' && (
            <select className="select" style={{ width: 130 }} value={genFormat} onChange={(e) => setGenFormat(e.target.value)}>
              <option value="single">Single Post</option>
              <option value="carousel">Carousel (3x)</option>
            </select>
          )}
          <button className="btn btn-primary" onClick={handleGenerateSingle} disabled={creating}>
            <Sparkles size={15} /> {creating ? 'Generating...' : 'Generate Post'}
          </button>
        </div>
      </div>

      {error && <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>{error}</div>}

      {loading ? (
        <div className="card">Loading posts...</div>
      ) : posts.length === 0 ? (
        <div className="card" style={{ color: 'var(--text-muted)' }}>No posts match your filter yet.</div>
      ) : (
        <div className="grid-3">
          {posts.map((post) => (
            <div
              key={post._id}
              className="card"
              onClick={() => setSelectedPost(post)}
              style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 10, padding: 14 }}
            >
              {post.images?.[0]?.publicUrl && (
                <img
                  src={resolveMediaUrl(post.images[0].publicUrl)}
                  alt={post.title}
                  style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 10 }}
                />
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ textTransform: 'capitalize' }}>{post.platform} • {post.format}</strong>
                <span className={`badge badge-${post.status}`}>{post.status}</span>
              </div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{post.title || post.topic}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {post.caption}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 'auto' }}>
                {post.publishedAt
                  ? `Published: ${new Date(post.publishedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`
                  : `Scheduled: ${new Date(post.scheduledFor).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedPost && (
        <PostModal
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
          onUpdated={(updated) => {
            setSelectedPost(updated);
            setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
          }}
          onDeleted={(id) => {
            setSelectedPost(null);
            setPosts((prev) => prev.filter((p) => p._id !== id));
          }}
        />
      )}
    </div>
  );
}
