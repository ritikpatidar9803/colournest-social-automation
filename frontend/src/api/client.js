const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function getToken() {
  return localStorage.getItem('cn_admin_token') || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('cn_admin_token', token);
  } else {
    localStorage.removeItem('cn_admin_token');
  }
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export async function apiRequest(path, { method = 'GET', body } = {}) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      setToken('');
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
