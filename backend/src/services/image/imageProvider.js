import { env } from '../../config/env.js';

/**
 * Generates a raw PNG/JPEG Buffer from the configured IMAGE_PROVIDER.
 * Supports: cloudflare | huggingface | gemini | together | openai
 */
export async function generateRawImage({ prompt, width = 1024, height = 1024 }) {
  const provider = env.image.provider;
  const apiKey = env.image.apiKey;
  const model = env.image.model;

  if (!apiKey) {
    const err = new Error(`IMAGE_API_KEY is not configured for IMAGE_PROVIDER="${provider}".`);
    err.statusCode = 400;
    throw err;
  }

  if (provider === 'cloudflare') {
    const accountId = env.image.cloudflareAccountId;
    if (!accountId && !env.image.baseUrl) {
      throw new Error('CLOUDFLARE_ACCOUNT_ID is required when IMAGE_PROVIDER="cloudflare".');
    }
    const targetModel = model || '@cf/black-forest-labs/flux-1-schnell';
    const base = env.image.baseUrl
      ? env.image.baseUrl.replace(/\/+$/, '')
      : `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run`;

    const res = await fetch(`${base}/${targetModel}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        steps: 4,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`Cloudflare Workers AI error (${res.status}): ${errText.slice(0, 300)}`);
    }

    if (contentType.includes('application/json')) {
      const data = await res.json();
      const b64 = data?.result?.image;
      if (!b64) {
        throw new Error(`Cloudflare Workers AI returned no image: ${JSON.stringify(data).slice(0, 200)}`);
      }
      return Buffer.from(b64, 'base64');
    }

    return Buffer.from(await res.arrayBuffer());
  }

  if (provider === 'huggingface') {
    const targetModel = model || 'black-forest-labs/FLUX.1-schnell';
    const baseUrl = (env.image.baseUrl || 'https://router.huggingface.co/hf-inference/models').replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/${targetModel}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'image/png',
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          width: Math.min(1024, width),
          height: Math.min(1024, height),
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`HuggingFace Image API error (${res.status}): ${errText.slice(0, 300)}`);
    }

    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  }

  if (provider === 'gemini') {
    const targetModel = model || 'imagen-3.0-generate-002';
    // Support Imagen 3 :predict or Gemini Flash Image :generateContent
    if (targetModel.startsWith('imagen')) {
      const aspectRatio = height > width ? '3:4' : '1:1';
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        targetModel
      )}:predict?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(`Gemini Imagen API error (${res.status}): ${data?.error?.message || res.statusText}`);
      }
      const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
      if (!b64) throw new Error('Gemini Imagen API did not return image bytes.');
      return Buffer.from(b64, 'base64');
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      targetModel
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`Gemini Image API error (${res.status}): ${data?.error?.message || res.statusText}`);
    }
    const inlinePart = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!inlinePart) throw new Error('Gemini Image API returned no inline image data.');
    return Buffer.from(inlinePart.inlineData.data, 'base64');
  }

  if (provider === 'together') {
    const res = await fetch('https://api.together.xyz/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model || 'black-forest-labs/FLUX.1-schnell-Free',
        prompt,
        width: Math.min(1024, width),
        height: Math.min(1024, height),
        steps: 4,
        n: 1,
        response_format: 'b64_json',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`Together Image API error (${res.status}): ${data?.error?.message || res.statusText}`);
    }
    const b64 = data?.data?.[0]?.b64_json;
    if (!b64) throw new Error('Together Image API returned no image data.');
    return Buffer.from(b64, 'base64');
  }

  if (provider === 'openai') {
    const targetModel = model || 'gpt-image-1';
    const size = height > width ? '1024x1536' : '1024x1024';
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: targetModel,
        prompt,
        n: 1,
        size: targetModel === 'dall-e-3' && height > width ? '1024x1792' : size,
        response_format: targetModel === 'gpt-image-1' ? undefined : 'b64_json',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`OpenAI Image API error (${res.status}): ${data?.error?.message || res.statusText}`);
    }
    const b64 = data?.data?.[0]?.b64_json;
    if (b64) return Buffer.from(b64, 'base64');
    const url = data?.data?.[0]?.url;
    if (url) {
      const imgRes = await fetch(url);
      return Buffer.from(await imgRes.arrayBuffer());
    }
    throw new Error('OpenAI Image API returned no image.');
  }

  throw new Error(`Unsupported IMAGE_PROVIDER "${provider}". Use huggingface, gemini, together, or openai.`);
}
