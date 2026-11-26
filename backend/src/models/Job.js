import mongoose from 'mongoose';

export const JOB_KINDS = ['internship', 'job'];
export const JOB_SOURCES = ['LinkedIn', 'Internshala', 'Other'];

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 80 },
    loc: { type: String, required: true, trim: true, maxlength: 80 },
    kind: { type: String, enum: JOB_KINDS, required: true },
    src: { type: String, enum: JOB_SOURCES, required: true },
    pay: { type: String, trim: true, maxlength: 60, default: '' },
    skills: { type: [{ type: String, trim: true, lowercase: true, maxlength: 30 }], default: [], validate: (v) => v.length <= 12 },
    applyUrl: { type: String, trim: true, maxlength: 300, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
    rejectionReason: { type: String, maxlength: 300 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ createdBy: 1, status: 1 });

export default mongoose.model('Job', jobSchema);