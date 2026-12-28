import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function LogsPage() {
  const [logs, setLogs] = useState([]);
  const [level, setLevel] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadLogs() {
    setLoading(true);
    try {
      const q = level ? `?level=${level}` : '';
      const res = await apiRequest(`/api/dashboard/logs${q}`);
      setLogs(res.logs || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLogs();
  }, [level]);

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h3 style={{ margin: 0 }}>API & Automation Logs</h3>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="select" style={{ width: 130 }} value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">All Levels</option>
            <option value="info">Info</option>
            <option value="warn">Warn</option>
            <option value="error">Error</option>
          </select>
          <button className="btn" onClick={loadLogs}><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>

      {loading ? (
        <div>Loading logs...</div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Time (IST)</th>
              <th>Level</th>
              <th>Service</th>
              <th>Action</th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l._id}>
                <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                  {new Date(l.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </td>
                <td>
                  <span className={`badge ${l.level === 'error' ? 'badge-failed' : l.level === 'warn' ? 'badge-publishing' : 'badge-published'}`}>
                    {l.level}
                  </span>
                </td>
                <td>{l.service}</td>
                <td><code>{l.action}</code></td>
                <td>{l.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
