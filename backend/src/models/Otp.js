import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    channel: { type: String, enum: ['email'], required: true },
    purpose: { type: String, enum: ['register', 'reset'], required: true },
    codeHash: String,
    expiresAt: Date,
    attempts: { type: Number, default: 0 },
    lockedUntil: Date,
    lastSentAt: Date,
    sendCount: { type: Number, default: 0 },
    windowStart: Date,
    purgeAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: true }
);

otpSchema.index({ user: 1, channel: 1, purpose: 1 }, { unique: true });

export default mongoose.model('Otp', otpSchema);