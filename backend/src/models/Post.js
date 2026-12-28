import mongoose from 'mongoose';

const imageAssetSchema = new mongoose.Schema(
  {
    localPath: { type: String, required: true },
    publicUrl: { type: String, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    promptUsed: { type: String, default: '' },
    slideTitle: { type: String, default: '' },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    platform: {
      type: String,
      enum: ['instagram', 'facebook', 'pinterest'],
      required: true,
      index: true,
    },
    format: {
      type: String,
      enum: ['single', 'carousel', 'pin'],
      default: 'single',
    },
    category: {
      type: String,
      enum: ['educational', 'fun_activities', 'product_promo', 'brand_awareness'],
      required: true,
    },
    calendarItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ContentCalendarItem',
    },
    topic: {
      type: String,
      required: true,
    },
    // Pinterest SEO title (and internal headline)
    title: {
      type: String,
      default: '',
      trim: true,
    },
    caption: {
      type: String,
      required: true,
    },
    hashtags: {
      type: [String],
      default: [],
    },
    seoKeywords: {
      type: [String],
      default: [],
    },
    destinationUrl: {
      type: String,
      default: 'https://www.colournest.in',
    },
    pinterestBoardId: {
      type: String,
      default: '',
    },
    images: {
      type: [imageAssetSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'approved', 'scheduled', 'publishing', 'published', 'failed'],
      default: 'scheduled',
      index: true,
    },
    scheduledFor: {
      type: Date,
      index: true,
    },
    scheduledSlotIST: {
      type: String,
      default: '',
    },
    publishedAt: Date,
    externalPostId: {
      type: String,
      default: '',
    },
    externalPostUrl: {
      type: String,
      default: '',
    },
    contentHash: {
      type: String,
      index: true,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    nextRetryAt: Date,
    lastError: {
      type: String,
      default: '',
    },
    aiProviderUsed: {
      type: String,
      default: '',
    },
    imageProviderUsed: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

postSchema.index({ platform: 1, status: 1, scheduledFor: 1 });
postSchema.index({ contentHash: 1, platform: 1 });

export const Post = mongoose.model('Post', postSchema);
