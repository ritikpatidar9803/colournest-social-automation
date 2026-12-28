import fs from 'fs/promises';
import { env } from '../../config/env.js';

let runtimeAccessToken = env.pinterest.accessToken;

function getActiveToken() {
  return runtimeAccessToken || env.pinterest.accessToken;
}

async function refreshPinterestToken() {
  if (!env.pinterest.refreshToken || !env.pinterest.clientId || !env.pinterest.clientSecret) {
    return null;
  }

  const basic = Buffer.from(`${env.pinterest.clientId}:${env.pinterest.clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: env.pinterest.refreshToken,
  });

  const res = await fetch(`${env.pinterest.apiBase}/oauth/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`Pinterest token refresh failed (${res.status}): ${data.message || res.statusText}`);
  }

  runtimeAccessToken = data.access_token;
  return runtimeAccessToken;
}

async function pinterestRequest(path, { method = 'GET', body } = {}, allowRetry = true) {
  const token = getActiveToken();
  if (!token) {
    throw new Error('PINTEREST_ACCESS_TOKEN is not configured.');
  }

  const res = await fetch(`${env.pinterest.apiBase}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (res.status === 401 && allowRetry) {
    const newToken = await refreshPinterestToken();
    if (newToken) {
      return pinterestRequest(path, { method, body }, false);
    }
    const err = new Error('Pinterest access token expired or invalid. Refresh token or re-authenticate.');
    err.code = 'TOKEN_EXPIRED';
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Pinterest API error (${res.status}): ${data.message || JSON.stringify(data)}`);
  }
  return data;
}

export async function listPinterestBoards() {
  const data = await pinterestRequest('/boards?page_size=50');
  return data.items || [];
}

export async function verifyPinterestHealth() {
  const result = {
    configured: Boolean(getActiveToken()),
    connected: false,
    username: null,
    boards: [],
    error: null,
  };

  if (!result.configured) {
    result.error = 'Missing PINTEREST_ACCESS_TOKEN.';
    return result;
  }

  try {
    const user = await pinterestRequest('/user_account');
    const boards = await listPinterestBoards();
    result.connected = true;
    result.username = user.username;
    result.boards = boards.map((b) => ({ id: b.id, name: b.name, privacy: b.privacy }));
  } catch (err) {
    result.error = err.message;
  }

  return result;
}

export async function publishPin({
  title,
  description,
  destinationUrl,
  boardId,
  imageUrl,
  localImagePath,
}) {
  const targetBoardId = boardId || env.pinterest.defaultBoardId;
  if (!targetBoardId) {
    throw new Error('Pinterest publishing failed: No board ID specified and PINTEREST_DEFAULT_BOARD_ID is not set.');
  }

  let mediaSource;
  if (imageUrl && /^https:\/\/.+/i.test(imageUrl) && !/localhost|127\.0\.0\.1/i.test(imageUrl)) {
    mediaSource = {
      source_type: 'image_url',
      url: imageUrl,
    };
  } else if (localImagePath) {
    const buf = await fs.readFile(localImagePath);
    mediaSource = {
      source_type: 'image_base64',
      content_type: 'image/png',
      data: buf.toString('base64'),
    };
  } else {
    throw new Error('Pinterest publishing failed: No valid image URL or local image file found.');
  }

  const pin = await pinterestRequest('/pins', {
    method: 'POST',
    body: {
      board_id: targetBoardId,
      title: String(title || '').slice(0, 100),
      description: String(description || '').slice(0, 500),
      link: destinationUrl || env.brandWebsite,
      media_source: mediaSource,
    },
  });

  return {
    externalPostId: pin.id,
    externalPostUrl: pin.id ? `https://www.pinterest.com/pin/${pin.id}/` : '',
  };
}
