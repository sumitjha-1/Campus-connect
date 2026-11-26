import mongoose from 'mongoose';

export const ALUMNI_KINDS = ['referral', 'internship', 'job'];

const alumniPostSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    batch: { type: String, trim: true, maxlength: 20, default: 'GBU' },
    branch: { type: String, trim: true, maxlength: 60, default: 'GBU alumnus' },
    company: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, trim: true, maxlength: 80, default: 'Alumnus' },
    kind: { type: String, enum: ALUMNI_KINDS, required: true },
    text: { type: String, required: true, trim: true, maxlength: 220 },
    skills: { type: [{ type: String, trim: true, lowercase: true, maxlength: 30 }], default: [], validate: (v) => v.length <= 12 },
    linkedin: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

alumniPostSchema.index({ createdAt: -1 });

export default mongoose.model('AlumniPost', alumniPostSchema);