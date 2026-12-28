import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import { env } from '../../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOGO_PATH = path.resolve(__dirname, '../../../assets/colournest-logo.png');

export const PLATFORM_DIMENSIONS = {
  instagram: { width: 1080, height: 1350 },
  facebook: { width: 1200, height: 1200 },
  pinterest: { width: 1000, height: 1500 },
};

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Resizes the AI-generated illustration to exact platform dimensions and composites
 * the official ColourNest logo, age badge, and www.colournest.in footer bar.
 */
export async function composeBrandedCreative({ rawBuffer, platform, headline = 'Creative Fun for Ages 2–6' }) {
  const { width, height } = PLATFORM_DIMENSIONS[platform] || PLATFORM_DIMENSIONS.facebook;
  const safeHeadline = escapeXml(headline.slice(0, 44));
  const brandName = escapeXml(env.brandName);
  const displayUrl = escapeXml(env.brandDisplayUrl);

  const footerHeight = Math.round(height * 0.13);
  const topPad = Math.round(width * 0.035);

  const hasLogo = fs.existsSync(LOGO_PATH);
  let logoLayer = null;
  let logoPillWidth = 250;
  let logoPillHeight = 58;

  if (hasLogo) {
    const targetLogoHeight = Math.round(width * 0.056); // ~56-67px tall
    const resizedLogo = await sharp(LOGO_PATH)
      .resize({ height: targetLogoHeight, fit: 'contain' })
      .png()
      .toBuffer();
    const logoMeta = await sharp(resizedLogo).metadata();
    logoPillWidth = (logoMeta.width || 220) + 28;
    logoPillHeight = (logoMeta.height || targetLogoHeight) + 18;
    logoLayer = {
      input: resizedLogo,
      top: topPad + 9,
      left: topPad + 14,
    };
  }

  const svgOverlay = `
  <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="cnFooterGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#FF6B6B" />
        <stop offset="50%" stop-color="#FF8E53" />
        <stop offset="100%" stop-color="#4ECDC4" />
      </linearGradient>
    </defs>

    <!-- Top-left Brand Pill (backs the official ColourNest logo) -->
    <rect x="${topPad}" y="${topPad}" width="${logoPillWidth}" height="${logoPillHeight}" rx="18" fill="#FFFDF7" fill-opacity="0.96" />
    ${
      hasLogo
        ? ''
        : `<circle cx="${topPad + 30}" cy="${topPad + 29}" r="14" fill="#FF6B6B" />
           <circle cx="${topPad + 42}" cy="${topPad + 29}" r="10" fill="#4ECDC4" fill-opacity="0.9" />
           <text x="${topPad + 64}" y="${topPad + 37}" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="bold" fill="#1E293B">${brandName}</text>`
    }

    <!-- Top-right Age Pill -->
    <rect x="${width - topPad - 175}" y="${topPad}" width="175" height="52" rx="26" fill="#FFE66D" fill-opacity="0.96" />
    <text x="${width - topPad - 87}" y="${topPad + 34}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="bold" fill="#1E293B">Ages 2–6</text>

    <!-- Bottom Branded Banner -->
    <rect x="0" y="${height - footerHeight}" width="${width}" height="${footerHeight}" fill="url(#cnFooterGrad)" fill-opacity="0.95" />
    <text x="${Math.round(width / 2)}" y="${height - footerHeight + Math.round(footerHeight * 0.42)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${Math.round(width * 0.036)}" font-weight="bold" fill="#FFFFFF">${safeHeadline}</text>
    <rect x="${Math.round(width / 2) - 180}" y="${height - footerHeight + Math.round(footerHeight * 0.56)}" width="360" height="44" rx="22" fill="#FFFFFF" />
    <text x="${Math.round(width / 2)}" y="${height - footerHeight + Math.round(footerHeight * 0.56) + 30}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="bold" fill="#0F172A">${displayUrl}</text>
  </svg>`;

  const composites = [{ input: Buffer.from(svgOverlay), top: 0, left: 0 }];
  if (logoLayer) composites.push(logoLayer);

  const finalBuffer = await sharp(rawBuffer)
    .resize(width, height, { fit: 'cover', position: 'center' })
    .composite(composites)
    .png({ quality: 92 })
    .toBuffer();

  return {
    buffer: finalBuffer,
    width,
    height,
  };
}
