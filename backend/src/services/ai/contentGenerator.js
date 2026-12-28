import crypto from 'crypto';
import { env } from '../../config/env.js';
import { generateAIText, extractJsonFromAI } from './aiProvider.js';

const PLATFORM_GUIDELINES = {
  instagram: {
    formatHint: 'Instagram post (1080x1350). Engaging hook in first line, warm parent-friendly tone, 12-18 relevant hashtags, CTA: Visit www.colournest.in',
  },
  facebook: {
    formatHint: 'Facebook Business Page post (1200x1200). Conversational storytelling for Indian moms & dads, clear benefit, include https://www.colournest.in link and 5-8 hashtags.',
  },
  pinterest: {
    formatHint: 'Pinterest Pin (1000x1500 vertical). Keyword-rich SEO title (max 90 chars), descriptive 2-3 sentence SEO description, and 8-12 Pinterest search keywords.',
  },
};

export async function generatePlatformContent({
  platform,
  format = 'single',
  topic,
  angle,
  category,
  targetAgeGroup = '2-6 years',
  destinationUrl = env.brandWebsite,
  previousCaptions = [],
}) {
  const systemPrompt = `You are a senior social media marketing expert for ColourNest (${env.brandDisplayUrl}), an Indian brand selling printable kids' colouring books and activity ebooks for children aged 2–6 years.
Your audience: Indian mothers and fathers with toddlers and preschoolers (ages 2–6).
Tone: Warm, encouraging, practical, family-friendly, and gently sales-focused without sounding spammy.
Never invent fake discounts or fake product claims. Always include ${env.brandDisplayUrl} as the call-to-action.
Return ONLY valid JSON.`;

  const isCarousel = platform === 'instagram' && format === 'carousel';
  const slideCount = isCarousel ? 3 : 1;

  const userPrompt = `Generate unique ${platform.toUpperCase()} content for ColourNest.
Topic: ${topic}
Angle: ${angle}
Category: ${category}
Target Age Group: ${targetAgeGroup}
Format: ${format} (${PLATFORM_GUIDELINES[platform]?.formatHint || ''})
Destination URL: ${destinationUrl}
${previousCaptions.length ? `Avoid repeating wording from these recent captions:\n- ${previousCaptions.slice(0, 3).join('\n- ')}` : ''}

Return a JSON object with exact keys:
{
  "title": "Short punchy title (for Pinterest SEO title <= 90 chars, or headline for FB/IG)",
  "caption": "Full ready-to-publish caption tailored to ${platform}. Include CTA to visit ${env.brandDisplayUrl}.",
  "hashtags": ["array", "of", "hashtags", "without_hash_symbol"],
  "seoKeywords": ["array", "of", "pinterest_or_search_keywords"],
  "imagePrompts": [
    ${
      isCarousel
        ? `"Prompt for slide 1: cute colourful cartoon illustration...", "Prompt for slide 2: ...", "Prompt for slide 3: ..."`
        : `"Detailed illustration prompt: bright cheerful cartoon illustration for kids aged ${targetAgeGroup}, cute friendly characters, crayons, colouring book vibe, pastel and vibrant colours, clean composition, NO text or watermarks in the generated artwork"`
    }
  ],
  "slideTitles": [${isCarousel ? '"Slide 1 short badge", "Slide 2 short badge", "Slide 3 short badge"' : '"Short 3-5 word visual badge"'}]
}

Important rules for imagePrompts:
- Generate exactly ${slideCount} prompt(s).
- Describe cute, bright, child-friendly cartoon illustrations (animals, kids colouring, crayons, shapes, nature).
- Explicitly instruct NO embedded text, NO gibberish letters, NO logos (our system adds crisp ColourNest branding afterward).
- Never depict misleading product mockups.`;

  const raw = await generateAIText({ systemPrompt, userPrompt, jsonMode: true, temperature: 0.85 });
  const parsed = extractJsonFromAI(raw);

  const normalizedHashtags = Array.isArray(parsed.hashtags)
    ? parsed.hashtags.map((h) => String(h).replace(/^#+/, '').trim()).filter(Boolean)
    : ['ColourNest', 'KidsColouring', 'IndianParents', 'PreschoolActivities'];

  const normalizedKeywords = Array.isArray(parsed.seoKeywords)
    ? parsed.seoKeywords.map((k) => String(k).trim()).filter(Boolean)
    : ['printable colouring pages for kids', 'preschool activity sheets India'];

  const imagePrompts = Array.isArray(parsed.imagePrompts) && parsed.imagePrompts.length
    ? parsed.imagePrompts.slice(0, slideCount)
    : [`Cute bright cartoon illustration of happy woodland animals with colourful crayons for kids, clean white and pastel background, storybook style, no text`];

  const slideTitles = Array.isArray(parsed.slideTitles) ? parsed.slideTitles : ['Creative Fun Ages 2–6'];

  const caption = String(parsed.caption || '').trim();
  const contentHash = crypto
    .createHash('sha256')
    .update(`${platform}:${topic}:${caption.slice(0, 120)}`)
    .digest('hex');

  return {
    title: String(parsed.title || topic).slice(0, 100),
    caption,
    hashtags: normalizedHashtags,
    seoKeywords: normalizedKeywords,
    imagePrompts,
    slideTitles,
    contentHash,
    aiProviderUsed: `${env.ai.provider}:${env.ai.model}`,
  };
}
