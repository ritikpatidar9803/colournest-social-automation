import mongoose from 'mongoose';

const platformScheduleSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    postsPerDay: { type: Number, min: 1, max: 5, default: 3 },
    // Times in HH:mm IST (staggered across platforms so identical content isn't posted simultaneously)
    slotsIST: {
      type: [String],
      default: ['09:00', '14:00', '19:00'],
    },
  },
  { _id: false }
);

const automationSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'default',
      unique: true,
    },
    isPaused: {
      type: Boolean,
      default: false,
    },
    requireManualApproval: {
      type: Boolean,
      default: false,
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    generationTimeIST: {
      type: String,
      default: '07:00',
    },
    maxRetries: {
      type: Number,
      min: 1,
      max: 5,
      default: 3,
    },
    platforms: {
      instagram: {
        type: platformScheduleSchema,
        default: () => ({
          enabled: true,
          postsPerDay: 3,
          slotsIST: ['09:00', '14:15', '19:00'],
        }),
      },
      facebook: {
        type: platformScheduleSchema,
        default: () => ({
          enabled: true,
          postsPerDay: 3,
          slotsIST: ['09:20', '14:35', '19:25'],
        }),
      },
      pinterest: {
        type: platformScheduleSchema,
        default: () => ({
          enabled: true,
          postsPerDay: 3,
          slotsIST: ['09:40', '14:55', '19:50'],
        }),
      },
    },
    pinterestDefaultBoardId: {
      type: String,
      default: '',
    },
    lastAutoGenerationAt: Date,
  },
  { timestamps: true }
);

export const AutomationSettings = mongoose.model('AutomationSettings', automationSettingsSchema);
