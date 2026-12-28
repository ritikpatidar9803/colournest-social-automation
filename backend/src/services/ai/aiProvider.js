import { env } from '../../config/env.js';

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

async function fetchWithRetry(url, options, maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, options);
      if (!RETRYABLE_STATUSES.has(res.status) || attempt === maxAttempts) {
        return res;
      }
      const delayMs = attempt * 2500;
      await new Promise((r) => setTimeout(r, delayMs));
    } catch (err) {
      lastError = err;
      if (attempt === maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, attempt * 2500));
    }
  }
  throw lastError;
}

/**
 * Calls the configured AI text provider and returns raw text output.
 * Supports: gemini | groq | openrouter | openai | ollama
 */
export async function generateAIText({ systemPrompt, userPrompt, jsonMode = true, temperature = 0.8 }) {
  const provider = env.ai.provider;
  const apiKey = env.ai.apiKey;
  const model = env.ai.model;

  if (provider !== 'ollama' && !apiKey) {
    const err = new Error(`AI_API_KEY is not configured for AI_PROVIDER="${provider}".`);
    err.statusCode = 400;
    throw err;
  }

  if (provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model || 'gemini-3.5-flash-lite'
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    };

    const res = await fetchWithRetry(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`Gemini API error (${res.status}): ${data?.error?.message || res.statusText}`);
    }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Gemini API returned an empty response.');
    }
    return text;
  }

  if (provider === 'ollama') {
    const baseUrl = (env.ai.baseUrl || 'http://localhost:11434').replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model || 'llama3.2',
        stream: false,
        format: jsonMode ? 'json' : undefined,
        options: { temperature },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`Ollama API error (${res.status}): ${data?.error || res.statusText}`);
    }
    return data?.message?.content || '';
  }

  // OpenAI-compatible providers: openai, groq, openrouter
  const baseUrls = {
    openai: env.ai.baseUrl || 'https://api.openai.com/v1',
    groq: env.ai.baseUrl || 'https://api.groq.com/openai/v1',
    openrouter: env.ai.baseUrl || 'https://openrouter.ai/api/v1',
  };

  const baseUrl = baseUrls[provider];
  if (!baseUrl) {
    throw new Error(`Unsupported AI_PROVIDER "${provider}". Use gemini, groq, openrouter, openai, or ollama.`);
  }

  const defaultModels = {
    openai: 'gpt-4o-mini',
    groq: 'llama-3.3-70b-versatile',
    openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
  };

  const res = await fetchWithRetry(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...(provider === 'openrouter' ? { 'HTTP-Referer': env.brandWebsite, 'X-Title': env.brandName } : {}),
    },
    body: JSON.stringify({
      model: model || defaultModels[provider],
      temperature,
      ...(jsonMode && provider === 'openai' ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${provider} API error (${res.status}): ${data?.error?.message || res.statusText}`);
  }

  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error(`${provider} API returned an empty response.`);
  }
  return text;
}

export function extractJsonFromAI(rawText) {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('AI response was not valid JSON.');
  }
}
