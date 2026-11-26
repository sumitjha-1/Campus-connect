import mongoose from 'mongoose';

const alumnusSchema = new mongoose.Schema(
  {
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    company: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, trim: true, maxlength: 80, default: 'Alumnus' },
    batch: { type: String, trim: true, maxlength: 20, default: 'GBU' },
    branch: { type: String, trim: true, maxlength: 60, default: 'GBU alumnus' },
    linkedin: { type: String, required: true, trim: true, maxlength: 300 },
    linkedinKey: { type: String, required: true, index: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    rejectionReason: { type: String, maxlength: 300 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  { timestamps: true }
);

alumnusSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Alumnus', alumnusSchema);