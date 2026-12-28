import mongoose from 'mongoose';

const apiLogSchema = new mongoose.Schema(
  {
    level: {
      type: String,
      enum: ['info', 'warn', 'error'],
      default: 'info',
      index: true,
    },
    service: {
      type: String,
      enum: ['meta', 'pinterest', 'ai', 'image', 'scheduler', 'auth', 'system'],
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
    },
    message: {
      type: String,
      required: true,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

apiLogSchema.index({ createdAt: -1 });

export const ApiLog = mongoose.model('ApiLog', apiLogSchema);
