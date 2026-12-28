import mongoose from 'mongoose';

const contentCalendarItemSchema = new mongoose.Schema(
  {
    dayNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    category: {
      type: String,
      enum: ['educational', 'fun_activities', 'product_promo', 'brand_awareness'],
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    angle: {
      type: String,
      required: true,
      trim: true,
    },
    targetAgeGroup: {
      type: String,
      default: '2-6 years',
    },
    suggestedFormat: {
      type: String,
      enum: ['single', 'carousel', 'pin'],
      default: 'single',
    },
    destinationUrl: {
      type: String,
      default: 'https://www.colournest.in',
    },
    productName: {
      type: String,
      default: '',
    },
    pinterestBoardId: {
      type: String,
      default: '',
    },
    usageCount: {
      type: Number,
      default: 0,
    },
    lastUsedAt: Date,
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

contentCalendarItemSchema.index({ dayNumber: 1 });
contentCalendarItemSchema.index({ isActive: 1, usageCount: 1, lastUsedAt: 1 });

export const ContentCalendarItem = mongoose.model('ContentCalendarItem', contentCalendarItemSchema);
