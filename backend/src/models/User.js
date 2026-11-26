import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    phone: { type: String, unique: true, sparse: true, trim: true, required: function () { return this.role === 'user'; } },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user', immutable: true },
    emailVerified: { type: Boolean, default: false },
    verificationStatus: { type: String, enum: ['not_submitted', 'pending', 'approved', 'rejected'], default: 'not_submitted' },
    mustChangePassword: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    notifyNewPosts: { type: Boolean, default: true },
    // Public profile fields. All optional, so existing users need no migration.
    avatar: { url: String, fileId: String },
    bio: { type: String, trim: true, maxlength: 200, default: '' },
    course: { type: String, trim: true, maxlength: 60, default: '' },
    department: { type: String, trim: true, maxlength: 60, default: '' },
    year: { type: String, enum: ['1st year', '2nd year', '3rd year', '4th year', '5th year', 'Alumnus', ''], default: '' },
    failedLoginCount: { type: Number, default: 0 },
    lockUntil: Date,
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: Date,
    pendingExpiresAt: { type: Date, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    for (const k of ['_id', '__v', 'passwordHash', 'failedLoginCount', 'lockUntil', 'tokenVersion', 'pendingExpiresAt']) delete ret[k];
    ret.avatar = ret.avatar?.url ? { url: ret.avatar.url } : undefined;
    return ret;
  },
});

export default mongoose.model('User', userSchema);