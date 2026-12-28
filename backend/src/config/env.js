import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || 'http://localhost:5000').replace(/\/+$/, ''),
  frontendUrl: (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  mongodbUri: process.env.MONGODB_URI || '',
  brandName: process.env.BRAND_NAME || 'ColourNest',
  brandWebsite: process.env.BRAND_WEBSITE || 'https://www.colournest.in',
  brandDisplayUrl: process.env.BRAND_DISPLAY_URL || 'www.colournest.in',
  ai: {
    provider: (process.env.AI_PROVIDER || 'gemini').toLowerCase(),
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || 'gemini-3.5-flash-lite',
    baseUrl: process.env.AI_BASE_URL || '',
  },
  image: {
    provider: (process.env.IMAGE_PROVIDER || 'huggingface').toLowerCase(),
    apiKey: process.env.IMAGE_API_KEY || '',
    model: process.env.IMAGE_MODEL || 'black-forest-labs/FLUX.1-schnell',
    baseUrl: process.env.IMAGE_BASE_URL || '',
    cloudflareAccountId: process.env.CLOUDFLARE_ACCOUNT_ID || '',
    imgbbApiKey: process.env.IMGBB_API_KEY || '',
  },
  meta: {
    graphVersion: process.env.META_GRAPH_VERSION || 'v21.0',
    appId: process.env.META_APP_ID || '',
    appSecret: process.env.META_APP_SECRET || '',
    pageId: process.env.META_PAGE_ID || '',
    pageAccessToken: process.env.META_PAGE_ACCESS_TOKEN || '',
    igUserId: process.env.META_IG_USER_ID || '',
  },
  pinterest: {
    apiBase: (process.env.PINTEREST_API_BASE || 'https://api.pinterest.com/v5').replace(/\/+$/, ''),
    accessToken: process.env.PINTEREST_ACCESS_TOKEN || '',
    refreshToken: process.env.PINTEREST_REFRESH_TOKEN || '',
    clientId: process.env.PINTEREST_CLIENT_ID || '',
    clientSecret: process.env.PINTEREST_CLIENT_SECRET || '',
    defaultBoardId: process.env.PINTEREST_DEFAULT_BOARD_ID || '',
  },
};

export function validateStartupEnv() {
  const warnings = [];
  if (!env.jwtSecret || env.jwtSecret.includes('replace_with')) {
    warnings.push('JWT_SECRET is not set to a secure random value.');
  }
  if (!env.mongodbUri) {
    warnings.push('MONGODB_URI is missing. Database connection will fail until configured.');
  }
  if (!env.ai.apiKey && env.ai.provider !== 'ollama') {
    warnings.push(`AI_API_KEY is missing for provider "${env.ai.provider}".`);
  }
  if (!env.image.apiKey) {
    warnings.push(`IMAGE_API_KEY is missing for provider "${env.image.provider}".`);
  }
  if (!env.meta.pageAccessToken || !env.meta.pageId) {
    warnings.push('Meta Facebook Page credentials (META_PAGE_ID, META_PAGE_ACCESS_TOKEN) are not configured.');
  }
  if (!env.meta.igUserId) {
    warnings.push('META_IG_USER_ID is not configured for Instagram publishing.');
  }
  if (!env.pinterest.accessToken) {
    warnings.push('PINTEREST_ACCESS_TOKEN is not configured for Pinterest publishing.');
  }
  return warnings;
}
