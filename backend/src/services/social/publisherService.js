import { Post } from '../../models/Post.js';
import { ContentCalendarItem } from '../../models/ContentCalendarItem.js';
import { AutomationSettings } from '../../models/AutomationSettings.js';
import { env } from '../../config/env.js';
import { logEvent } from '../../utils/logger.js';
import { getTodayISTBounds } from '../../utils/istTime.js';
import { selectNextTopic } from '../calendarService.js';
import { generatePlatformContent } from '../ai/contentGenerator.js';
import { generateRawImage } from '../image/imageProvider.js';
import { composeBrandedCreative, PLATFORM_DIMENSIONS } from '../image/imageComposer.js';
import { saveCreativeImage } from '../image/mediaStorage.js';
import { publishToFacebookPage, publishToInstagram } from './metaService.js';
import { publishPin } from './pinterestService.js';

export async function getOrCreateSettings() {
  let settings = await AutomationSettings.findOne({ singletonKey: 'default' });
  if (!settings) {
    settings = await AutomationSettings.create({
      singletonKey: 'default',
      pinterestDefaultBoardId: env.pinterest.defaultBoardId || '',
    });
  }
  return settings;
}

export async function buildAndSavePost({
  platform,
  calendarItem,
  scheduledFor,
  scheduledSlotIST = '',
  requireManualApproval = false,
  formatOverride,
}) {
  const topicItem = calendarItem || (await selectNextTopic());
  if (!topicItem) {
    throw new Error('No active content calendar topics found.');
  }

  const format =
    formatOverride ||
    (platform === 'pinterest' ? 'pin' : 'single');

  const recentPosts = await Post.find({ platform })
    .sort({ createdAt: -1 })
    .limit(5)
    .select('caption contentHash');
  const previousCaptions = recentPosts.map((p) => p.caption);

  const generated = await generatePlatformContent({
    platform,
    format,
    topic: topicItem.topic,
    angle: topicItem.angle,
    category: topicItem.category,
    targetAgeGroup: topicItem.targetAgeGroup,
    destinationUrl: topicItem.destinationUrl || env.brandWebsite,
    previousCaptions,
  });

  // Duplicate prevention
  const duplicate = await Post.findOne({
    platform,
    contentHash: generated.contentHash,
    createdAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
  });
  if (duplicate) {
    throw new Error(`Duplicate content detected for ${platform} on topic "${topicItem.topic}".`);
  }

  const dims = PLATFORM_DIMENSIONS[platform] || PLATFORM_DIMENSIONS.facebook;
  const images = [];

  for (let i = 0; i < generated.imagePrompts.length; i++) {
    const prompt = generated.imagePrompts[i];
    const slideTitle = generated.slideTitles[i] || generated.title || 'Creative Fun for Ages 2–6';
    const rawBuffer = await generateRawImage({ prompt, width: dims.width, height: dims.height });
    const composed = await composeBrandedCreative({
      rawBuffer,
      platform,
      headline: slideTitle,
    });
    const saved = await saveCreativeImage({ buffer: composed.buffer, platform });
    images.push({
      localPath: saved.localPath,
      publicUrl: saved.publicUrl,
      width: composed.width,
      height: composed.height,
      promptUsed: prompt,
      slideTitle,
    });
  }

  const settings = await getOrCreateSettings();
  const boardId =
    topicItem.pinterestBoardId || settings.pinterestDefaultBoardId || env.pinterest.defaultBoardId || '';

  const post = await Post.create({
    platform,
    format,
    category: topicItem.category,
    calendarItemId: topicItem._id,
    topic: topicItem.topic,
    title: generated.title,
    caption: generated.caption,
    hashtags: generated.hashtags,
    seoKeywords: generated.seoKeywords,
    destinationUrl: topicItem.destinationUrl || env.brandWebsite,
    pinterestBoardId: platform === 'pinterest' ? boardId : '',
    images,
    status: requireManualApproval ? 'draft' : 'scheduled',
    scheduledFor: scheduledFor || new Date(),
    scheduledSlotIST,
    contentHash: generated.contentHash,
    aiProviderUsed: generated.aiProviderUsed,
    imageProviderUsed: `${env.image.provider}:${env.image.model}`,
  });

  await ContentCalendarItem.updateOne(
    { _id: topicItem._id },
    { $inc: { usageCount: 1 }, $set: { lastUsedAt: new Date() } }
  );

  await logEvent({
    level: 'info',
    service: 'ai',
    action: 'GENERATE_POST',
    postId: post._id,
    message: `Generated ${platform} (${format}) post for "${topicItem.topic}"`,
  });

  return post;
}

export async function regeneratePostCaption(postId) {
  const post = await Post.findById(postId);
  if (!post) throw new Error('Post not found.');

  const calendarItem = post.calendarItemId ? await ContentCalendarItem.findById(post.calendarItemId) : null;
  const generated = await generatePlatformContent({
    platform: post.platform,
    format: post.format,
    topic: post.topic,
    angle: calendarItem?.angle || post.topic,
    category: post.category,
    targetAgeGroup: calendarItem?.targetAgeGroup || '2-6 years',
    destinationUrl: post.destinationUrl || env.brandWebsite,
    previousCaptions: [post.caption],
  });

  post.title = generated.title;
  post.caption = generated.caption;
  post.hashtags = generated.hashtags;
  post.seoKeywords = generated.seoKeywords;
  post.contentHash = generated.contentHash;
  post.aiProviderUsed = generated.aiProviderUsed;
  await post.save();

  await logEvent({
    level: 'info',
    service: 'ai',
    action: 'REGENERATE_CAPTION',
    postId: post._id,
    message: `Regenerated caption for ${post.platform} post`,
  });

  return post;
}

export async function regeneratePostImages(postId) {
  const post = await Post.findById(postId);
  if (!post) throw new Error('Post not found.');

  const dims = PLATFORM_DIMENSIONS[post.platform] || PLATFORM_DIMENSIONS.facebook;
  const prompts =
    post.images.length > 0
      ? post.images.map((img) => ({
          prompt:
            img.promptUsed ||
            `Bright flat-lay product marketing photo of printed kids colouring book and activity ebook pages about ${post.topic} for ages 2-6, crisp white A4 sheets with cute colouring line art and colourful crayons on a clean pastel desk, warm lighting, no text`,
          slideTitle: img.slideTitle || post.title || 'Printable Activity Ebooks',
        }))
      : [
          {
            prompt: `Bright flat-lay product marketing photo of printed kids colouring book and activity ebook pages about ${post.topic} for ages 2-6, crisp white A4 sheets with cute colouring line art and colourful crayons on a clean pastel desk, warm lighting, no text`,
            slideTitle: post.title || 'Printable Activity Ebooks',
          },
        ];

  const newImages = [];
  for (const item of prompts) {
    const rawBuffer = await generateRawImage({ prompt: item.prompt, width: dims.width, height: dims.height });
    const composed = await composeBrandedCreative({
      rawBuffer,
      platform: post.platform,
      headline: item.slideTitle,
    });
    const saved = await saveCreativeImage({ buffer: composed.buffer, platform: post.platform });
    newImages.push({
      localPath: saved.localPath,
      publicUrl: saved.publicUrl,
      width: composed.width,
      height: composed.height,
      promptUsed: item.prompt,
      slideTitle: item.slideTitle,
    });
  }

  post.images = newImages;
  post.imageProviderUsed = `${env.image.provider}:${env.image.model}`;
  await post.save();

  await logEvent({
    level: 'info',
    service: 'image',
    action: 'REGENERATE_IMAGE',
    postId: post._id,
    message: `Regenerated ${newImages.length} creative(s) for ${post.platform} post`,
  });

  return post;
}

export async function publishPostNow(postId) {
  const post = await Post.findById(postId);
  if (!post) throw new Error('Post not found.');
  if (post.status === 'published') {
    throw new Error('Post is already published.');
  }

  // Respect daily platform safety limit (max 25/day)
  const { start, end } = getTodayISTBounds();
  const publishedToday = await Post.countDocuments({
    platform: post.platform,
    status: 'published',
    publishedAt: { $gte: start, $lte: end },
  });
  if (publishedToday >= 25) {
    throw new Error(`Daily safety publishing limit reached for ${post.platform} (${publishedToday}/25).`);
  }

  post.status = 'publishing';
  await post.save();

  const settings = await getOrCreateSettings();
  const hashtagsLine = post.hashtags.length ? `\n\n${post.hashtags.map((h) => `#${h}`).join(' ')}` : '';
  const fullCaption = `${post.caption}${hashtagsLine}`;

  try {
    let result;
    if (post.platform === 'facebook') {
      const primaryImg = post.images[0];
      if (!primaryImg) throw new Error('Facebook post has no image.');
      result = await publishToFacebookPage({
        caption: fullCaption,
        destinationUrl: post.destinationUrl,
        imageUrl: primaryImg.publicUrl,
      });
    } else if (post.platform === 'instagram') {
      result = await publishToInstagram({
        caption: fullCaption,
        images: post.images,
      });
    } else if (post.platform === 'pinterest') {
      const primaryImg = post.images[0];
      if (!primaryImg) throw new Error('Pinterest Pin has no image.');
      const keywordsText = post.seoKeywords.length ? ` | ${post.seoKeywords.slice(0, 5).join(', ')}` : '';
      result = await publishPin({
        title: post.title || post.topic,
        description: `${post.caption}${keywordsText}`,
        destinationUrl: post.destinationUrl,
        boardId: post.pinterestBoardId || settings.pinterestDefaultBoardId,
        imageUrl: primaryImg.publicUrl,
        localImagePath: primaryImg.localPath,
      });
    } else {
      throw new Error(`Unsupported platform: ${post.platform}`);
    }

    post.status = 'published';
    post.publishedAt = new Date();
    post.externalPostId = result.externalPostId || '';
    post.externalPostUrl = result.externalPostUrl || '';
    post.lastError = '';
    post.nextRetryAt = undefined;
    await post.save();

    await logEvent({
      level: 'info',
      service: post.platform === 'pinterest' ? 'pinterest' : 'meta',
      action: 'PUBLISH_SUCCESS',
      postId: post._id,
      message: `Published to ${post.platform} (external ID: ${post.externalPostId || 'n/a'})`,
    });

    return post;
  } catch (err) {
    const nextRetryCount = (post.retryCount || 0) + 1;
    const maxRetries = settings.maxRetries || 3;
    const backoffMinutes = Math.pow(2, nextRetryCount) * 5; // 10m, 20m, 40m

    post.status = 'failed';
    post.retryCount = nextRetryCount;
    post.lastError = err.message;
    post.nextRetryAt =
      nextRetryCount <= maxRetries && err.code !== 'TOKEN_EXPIRED'
        ? new Date(Date.now() + backoffMinutes * 60 * 1000)
        : undefined;
    await post.save();

    await logEvent({
      level: 'error',
      service: post.platform === 'pinterest' ? 'pinterest' : 'meta',
      action: err.code === 'TOKEN_EXPIRED' ? 'TOKEN_EXPIRED' : 'PUBLISH_FAILED',
      postId: post._id,
      message: err.message,
      details: { retryCount: nextRetryCount, nextRetryAt: post.nextRetryAt },
    });

    throw err;
  }
}
