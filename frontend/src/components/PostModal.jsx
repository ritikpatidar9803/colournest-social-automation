import React, { useState } from 'react';
import { X, RefreshCw, Send, CheckCircle, Save, Trash2 } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../api/client.js';

export default function PostModal({ post, onClose, onUpdated, onDeleted }) {
  const [title, setTitle] = useState(post.title || '');
  const [caption, setCaption] = useState(post.caption || '');
  const [hashtagsText, setHashtagsText] = useState((post.hashtags || []).join(', '));
  const [keywordsText, setKeywordsText] = useState((post.seoKeywords || []).join(', '));
  const [destinationUrl, setDestinationUrl] = useState(post.destinationUrl || 'https://www.colournest.in');
  const [pinterestBoardId, setPinterestBoardId] = useState(post.pinterestBoardId || '');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSave() {
    setBusy('save');
    setError('');
    setMessage('');
    try {
      const hashtags = hashtagsText
        .split(',')
        .map((s) => s.trim().replace(/^#+/, ''))
        .filter(Boolean);
      const seoKeywords = keywordsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiRequest(`/api/posts/${post._id}`, {
        method: 'PATCH',
        body: { title, caption, hashtags, seoKeywords, destinationUrl, pinterestBoardId },
      });
      setMessage('Changes saved.');
      onUpdated(res.post);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function handleRegenerateCaption() {
    setBusy('caption');
    setError('');
    setMessage('');
    try {
      const res = await apiRequest(`/api/posts/${post._id}/regenerate-caption`, { method: 'POST' });
      setTitle(res.post.title || '');
      setCaption(res.post.caption || '');
      setHashtagsText((res.post.hashtags || []).join(', '));
      setKeywordsText((res.post.seoKeywords || []).join(', '));
      setMessage('Caption regenerated with AI.');
      onUpdated(res.post);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function handleRegenerateImage() {
    setBusy('image');
    setError('');
    setMessage('');
    try {
      const res = await apiRequest(`/api/posts/${post._id}/regenerate-image`, { method: 'POST' });
      setMessage('Creative image(s) regenerated.');
      onUpdated(res.post);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function handleApprove() {
    setBusy('approve');
    setError('');
    try {
      const res = await apiRequest(`/api/posts/${post._id}/approve`, { method: 'POST' });
      setMessage('Post approved for scheduled publishing.');
      onUpdated(res.post);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function handlePublishNow() {
    setBusy('publish');
    setError('');
    setMessage('');
    try {
      const res = await apiRequest(`/api/posts/${post._id}/publish`, { method: 'POST' });
      setMessage('Published successfully!');
      onUpdated(res.post);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this post?')) return;
    setBusy('delete');
    try {
      await apiRequest(`/api/posts/${post._id}`, { method: 'DELETE' });
      onDeleted(post._id);
    } catch (err) {
      setError(err.message);
      setBusy('');
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <span className={`badge badge-${post.status}`} style={{ marginRight: 8 }}>{post.status}</span>
            <strong style={{ textTransform: 'capitalize' }}>{post.platform}</strong> ({post.format})
          </div>
          <button className="btn" onClick={onClose}><X size={16} /></button>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13.5 }}>
            {error}
          </div>
        )}
        {message && (
          <div style={{ background: '#dcfce7', color: '#166534', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13.5 }}>
            {message}
          </div>
        )}
        {post.lastError && (
          <div style={{ background: '#fef3c7', color: '#92400e', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13 }}>
            <strong>Last Error:</strong> {post.lastError}
          </div>
        )}

        <div className="grid-2">
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong>Creative Preview</strong>
              <button className="btn" onClick={handleRegenerateImage} disabled={Boolean(busy) || post.status === 'published'}>
                <RefreshCw size={14} /> {busy === 'image' ? 'Generating...' : 'Regenerate Image'}
              </button>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {(post.images || []).map((img, idx) => (
                <div key={idx} style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', background: '#f8fafc' }}>
                  <img
                    src={resolveMediaUrl(img.publicUrl)}
                    alt={img.slideTitle || post.topic}
                    style={{ width: '100%', maxHeight: 380, objectFit: 'contain', display: 'block' }}
                  />
                  <div style={{ padding: '6px 10px', fontSize: 12, color: 'var(--text-muted)' }}>
                    {img.width}x{img.height}px {img.slideTitle ? `• ${img.slideTitle}` : ''}
                  </div>
                </div>
              ))}
              {(!post.images || post.images.length === 0) && (
                <div style={{ padding: 24, textAlign: 'center', border: '1px dashed var(--border)', borderRadius: 10 }}>
                  No image generated yet.
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 600 }}>Title / Pin Headline</label>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <label style={{ fontSize: 12.5, fontWeight: 600 }}>Caption / Description</label>
                <button className="btn" onClick={handleRegenerateCaption} disabled={Boolean(busy) || post.status === 'published'}>
                  <RefreshCw size={14} /> {busy === 'caption' ? 'Writing...' : 'Regenerate Caption'}
                </button>
              </div>
              <textarea className="textarea" value={caption} onChange={(e) => setCaption(e.target.value)} />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 600 }}>Hashtags (comma-separated)</label>
              <input className="input" value={hashtagsText} onChange={(e) => setHashtagsText(e.target.value)} />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 600 }}>SEO Keywords (Pinterest)</label>
              <input className="input" value={keywordsText} onChange={(e) => setKeywordsText(e.target.value)} />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 600 }}>Destination URL</label>
              <input className="input" value={destinationUrl} onChange={(e) => setDestinationUrl(e.target.value)} />
            </div>

            {post.platform === 'pinterest' && (
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600 }}>Pinterest Board ID</label>
                <input className="input" value={pinterestBoardId} onChange={(e) => setPinterestBoardId(e.target.value)} placeholder="Board ID" />
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              <button className="btn" onClick={handleSave} disabled={Boolean(busy)}>
                <Save size={14} /> {busy === 'save' ? 'Saving...' : 'Save Edits'}
              </button>
              {post.status === 'draft' && (
                <button className="btn" onClick={handleApprove} disabled={Boolean(busy)}>
                  <CheckCircle size={14} /> Approve
                </button>
              )}
              {post.status !== 'published' && (
                <button className="btn btn-primary" onClick={handlePublishNow} disabled={Boolean(busy)}>
                  <Send size={14} /> {busy === 'publish' ? 'Publishing...' : 'Manual Publish Now'}
                </button>
              )}
              <button className="btn btn-danger" onClick={handleDelete} disabled={Boolean(busy)}>
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
