import { env } from '../../config/env.js';

function getGraphBase() {
  return `https://graph.facebook.com/${env.meta.graphVersion}`;
}

function assertPublicHttpsUrl(url, platformName) {
  if (!url || !/^https:\/\/.+/i.test(url) || /localhost|127\.0\.0\.1/i.test(url)) {
    const err = new Error(
      `${platformName} Graph API requires a publicly accessible HTTPS image URL. Current URL: "${url}". Set PUBLIC_BASE_URL to your HTTPS backend domain or configure IMGBB_API_KEY.`
    );
    err.code = 'INVALID_MEDIA_URL';
    throw err;
  }
}

function parseMetaError(data, fallbackMsg) {
  const errObj = data?.error || {};
  const err = new Error(errObj.message || fallbackMsg);
  err.metaCode = errObj.code;
  err.metaSubcode = errObj.error_subcode;
  if (errObj.code === 190) {
    err.code = 'TOKEN_EXPIRED';
  }
  return err;
}

async function graphRequest(path, { method = 'GET', params = {} } = {}) {
  const base = getGraphBase();
  const url = new URL(`${base}${path}`);

  if (method === 'GET') {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
    const res = await fetch(url.toString());
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      throw parseMetaError(data, `Meta Graph API GET ${path} failed (${res.status})`);
    }
    return data;
  }

  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) {
      body.set(k, Array.isArray(v) ? v.join(',') : String(v));
    }
  }

  const res = await fetch(url.toString(), {
    method,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw parseMetaError(data, `Meta Graph API ${method} ${path} failed (${res.status})`);
  }
  return data;
}

export async function verifyMetaHealth() {
  const result = {
    facebook: { configured: false, connected: false, pageName: null, error: null },
    instagram: { configured: false, connected: false, igUserId: env.meta.igUserId || null, error: null },
    token: { valid: null, expiresAt: null, scopes: [] },
  };

  if (!env.meta.pageId || !env.meta.pageAccessToken) {
    result.facebook.error = 'Missing META_PAGE_ID or META_PAGE_ACCESS_TOKEN.';
    result.instagram.error = 'Missing Meta Page credentials.';
    return result;
  }

  result.facebook.configured = true;
  try {
    const pageInfo = await graphRequest(`/${env.meta.pageId}`, {
      params: {
        fields: 'id,name,instagram_business_account',
        access_token: env.meta.pageAccessToken,
      },
    });
    result.facebook.connected = true;
    result.facebook.pageName = pageInfo.name || pageInfo.id;

    const linkedIgId = env.meta.igUserId || pageInfo?.instagram_business_account?.id;
    if (linkedIgId) {
      result.instagram.configured = true;
      result.instagram.igUserId = linkedIgId;
      try {
        const igInfo = await graphRequest(`/${linkedIgId}`, {
          params: {
            fields: 'id,username',
            access_token: env.meta.pageAccessToken,
          },
        });
        result.instagram.connected = true;
        result.instagram.username = igInfo.username || igInfo.id;
      } catch (igErr) {
        result.instagram.error = igErr.message;
      }
    } else {
      result.instagram.error = 'Missing META_IG_USER_ID (and no linked instagram_business_account found on Page).';
    }

    if (env.meta.appId && env.meta.appSecret) {
      const debug = await graphRequest('/debug_token', {
        params: {
          input_token: env.meta.pageAccessToken,
          access_token: `${env.meta.appId}|${env.meta.appSecret}`,
        },
      });
      const d = debug?.data || {};
      result.token.valid = Boolean(d.is_valid);
      result.token.expiresAt = d.expires_at ? new Date(d.expires_at * 1000).toISOString() : 'never';
      result.token.scopes = d.scopes || [];
    }
  } catch (err) {
    result.facebook.error = err.message;
    if (!result.instagram.error) result.instagram.error = err.message;
  }

  return result;
}

export async function publishToFacebookPage({ caption, destinationUrl, imageUrl }) {
  if (!env.meta.pageId || !env.meta.pageAccessToken) {
    throw new Error('Facebook publishing failed: META_PAGE_ID or META_PAGE_ACCESS_TOKEN is not set.');
  }
  assertPublicHttpsUrl(imageUrl, 'Facebook');

  const fullMessage = destinationUrl && !caption.includes(destinationUrl)
    ? `${caption}\n\nExplore more: ${destinationUrl}`
    : caption;

  const data = await graphRequest(`/${env.meta.pageId}/photos`, {
    method: 'POST',
    params: {
      url: imageUrl,
      caption: fullMessage,
      published: 'true',
      access_token: env.meta.pageAccessToken,
    },
  });

  const externalPostId = data.post_id || data.id;
  return {
    externalPostId,
    externalPostUrl: externalPostId ? `https://www.facebook.com/${externalPostId.replace('_', '/posts/')}` : '',
  };
}

async function waitForIgContainerReady(creationId) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const status = await graphRequest(`/${creationId}`, {
      params: {
        fields: 'status_code',
        access_token: env.meta.pageAccessToken,
      },
    });
    if (!status.status_code || status.status_code === 'FINISHED') return;
    if (status.status_code === 'ERROR') {
      throw new Error(`Instagram media container ${creationId} failed processing.`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

export async function publishToInstagram({ caption, images }) {
  if (!env.meta.igUserId || !env.meta.pageAccessToken) {
    throw new Error('Instagram publishing failed: META_IG_USER_ID or META_PAGE_ACCESS_TOKEN is not set.');
  }
  if (!images || images.length === 0) {
    throw new Error('Instagram publishing failed: At least one image is required.');
  }

  for (const img of images) {
    assertPublicHttpsUrl(img.publicUrl, 'Instagram');
  }

  let creationId;

  if (images.length === 1) {
    const container = await graphRequest(`/${env.meta.igUserId}/media`, {
      method: 'POST',
      params: {
        image_url: images[0].publicUrl,
        caption,
        access_token: env.meta.pageAccessToken,
      },
    });
    creationId = container.id;
    await waitForIgContainerReady(creationId);
  } else {
    // Carousel: create child containers first
    const childIds = [];
    for (const img of images.slice(0, 10)) {
      const child = await graphRequest(`/${env.meta.igUserId}/media`, {
        method: 'POST',
        params: {
          image_url: img.publicUrl,
          is_carousel_item: 'true',
          access_token: env.meta.pageAccessToken,
        },
      });
      await waitForIgContainerReady(child.id);
      childIds.push(child.id);
    }

    const carousel = await graphRequest(`/${env.meta.igUserId}/media`, {
      method: 'POST',
      params: {
        media_type: 'CAROUSEL',
        children: childIds,
        caption,
        access_token: env.meta.pageAccessToken,
      },
    });
    creationId = carousel.id;
    await waitForIgContainerReady(creationId);
  }

  const published = await graphRequest(`/${env.meta.igUserId}/media_publish`, {
    method: 'POST',
    params: {
      creation_id: creationId,
      access_token: env.meta.pageAccessToken,
    },
  });

  return {
    externalPostId: published.id,
    externalPostUrl: '',
  };
}
