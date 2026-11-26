import mongoose from 'mongoose';

const verificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    idFile: { fileId: String, filePath: String },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    submittedAt: { type: Date, default: Date.now },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    rejectionReason: { type: String, maxlength: 300 },
  },
  { timestamps: true }
);

verificationSchema.index({ status: 1, submittedAt: 1 });

export default mongoose.model('Verification', verificationSchema);