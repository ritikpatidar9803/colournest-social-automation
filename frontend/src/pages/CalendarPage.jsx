import React, { useEffect, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function CalendarPage() {
  const [data, setData] = useState({ items: [], distribution: {}, total: 0 });
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState('');
  const [angle, setAngle] = useState('');
  const [category, setCategory] = useState('educational');
  const [suggestedFormat, setSuggestedFormat] = useState('single');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  async function loadCalendar() {
    setLoading(true);
    try {
      const res = await apiRequest('/api/calendar');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCalendar();
  }, []);

  async function handleAddTopic(e) {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/calendar', {
        method: 'POST',
        body: {
          dayNumber: (data.total || 0) + 1,
          category,
          topic,
          angle,
          suggestedFormat,
        },
      });
      setTopic('');
      setAngle('');
      setMsg('Topic added to content calendar.');
      await loadCalendar();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleQuickGenerate(item, platform) {
    setError('');
    setMsg(`Generating ${platform} post for "${item.topic}"...`);
    try {
      await apiRequest('/api/posts/generate-single', {
        method: 'POST',
        body: {
          platform,
          format: platform === 'pinterest' ? 'pin' : item.suggestedFormat,
          calendarItemId: item._id,
          requireManualApproval: true,
        },
      });
      setMsg(`Created ${platform} draft for "${item.topic}". View it in Posts & History.`);
      await loadCalendar();
    } catch (err) {
      setError(err.message);
      setMsg('');
    }
  }

  const dist = data.distribution || {};
  const total = data.total || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="grid-4">
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Educational (Target 40%)</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{dist.educational || 0} ({Math.round(((dist.educational || 0) / total) * 100)}%)</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Fun Activities (Target 30%)</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{dist.fun_activities || 0} ({Math.round(((dist.fun_activities || 0) / total) * 100)}%)</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Product Promo (Target 20%)</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{dist.product_promo || 0} ({Math.round(((dist.product_promo || 0) / total) * 100)}%)</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Brand Awareness (Target 10%)</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{dist.brand_awareness || 0} ({Math.round(((dist.brand_awareness || 0) / total) * 100)}%)</div>
        </div>
      </div>

      {error && <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>{error}</div>}
      {msg && <div className="card" style={{ background: '#dcfce7', color: '#166534' }}>{msg}</div>}

      <form className="card" onSubmit={handleAddTopic} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, alignItems: 'end' }}>
        <div>
          <label style={{ fontSize: 12, fontWeight: 600 }}>Category</label>
          <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="educational">Educational (40%)</option>
            <option value="fun_activities">Fun Activities (30%)</option>
            <option value="product_promo">Product Promo (20%)</option>
            <option value="brand_awareness">Brand Awareness (10%)</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 600 }}>Topic</label>
          <input className="input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Dinosaur Colouring Fun" required />
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 600 }}>Parent Angle</label>
          <input className="input" value={angle} onChange={(e) => setAngle(e.target.value)} placeholder="Why Indian parents love it..." required />
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 600 }}>Format</label>
          <select className="select" value={suggestedFormat} onChange={(e) => setSuggestedFormat(e.target.value)}>
            <option value="single">Single</option>
            <option value="carousel">Carousel</option>
          </select>
        </div>
        <button className="btn btn-primary" type="submit"><Plus size={15} /> Add Topic</button>
      </form>

      <div className="card" style={{ overflowX: 'auto' }}>
        <h3 style={{ marginTop: 0 }}>30-Day Content Calendar ({data.total} Topics)</h3>
        {loading ? (
          <div>Loading calendar...</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Category</th>
                <th>Topic & Angle</th>
                <th>Used</th>
                <th>Quick Generate</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item._id}>
                  <td><strong>Day {item.dayNumber}</strong></td>
                  <td><span className="badge badge-draft">{item.category.replace('_', ' ')}</span></td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{item.topic}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{item.angle}</div>
                  </td>
                  <td>{item.usageCount}x</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button className="btn" onClick={() => handleQuickGenerate(item, 'instagram')}><Sparkles size={12} /> IG</button>
                      <button className="btn" onClick={() => handleQuickGenerate(item, 'facebook')}><Sparkles size={12} /> FB</button>
                      <button className="btn" onClick={() => handleQuickGenerate(item, 'pinterest')}><Sparkles size={12} /> Pin</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
