import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from '../../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const CREATIVES_DIR = process.env.VERCEL
  ? path.join('/tmp', 'colournest-creatives')
  : path.resolve(__dirname, '../../../uploads/creatives');

export async function saveCreativeImage({ buffer, platform }) {
  await fs.mkdir(CREATIVES_DIR, { recursive: true });
  const filename = `${platform}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.png`;
  const localPath = path.join(CREATIVES_DIR, filename);
  await fs.writeFile(localPath, buffer);

  let publicUrl = `${env.publicBaseUrl}/media/creatives/${filename}`;

  // Optional free-tier ImgBB hosting so Meta Graph API can fetch the image even if backend is local/ephemeral
  if (env.image.imgbbApiKey) {
    try {
      const form = new URLSearchParams();
      form.append('key', env.image.imgbbApiKey);
      form.append('image', buffer.toString('base64'));
      form.append('name', filename.replace(/\.png$/, ''));

      const res = await fetch('https://api.imgbb.com/1/upload', {
        method: 'POST',
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.data?.url) {
        publicUrl = data.data.url;
      }
    } catch (err) {
      console.warn('[MediaStorage] ImgBB upload failed, using local public URL:', err.message);
    }
  }

  return {
    filename,
    localPath,
    publicUrl,
  };
}
