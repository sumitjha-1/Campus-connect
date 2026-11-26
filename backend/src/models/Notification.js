import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true, maxlength: 40 },
    title: { type: String, required: true, maxlength: 120 },
    text: { type: String, required: true, maxlength: 300 }, // safe text only, never private details
    link: { type: String, maxlength: 200, default: '/inbox' },
    readAt: Date,
    createdAt: { type: Date, default: Date.now, index: { expireAfterSeconds: 90 * 24 * 3600 } }, // auto-delete after 90 days
  },
  { versionKey: false }
);

notificationSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);