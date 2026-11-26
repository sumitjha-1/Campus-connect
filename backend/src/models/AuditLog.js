import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    action: { type: String, required: true, index: true },
    target: String,
    ip: String,
    meta: mongoose.Schema.Types.Mixed,
    createdAt: { type: Date, default: Date.now, index: { expireAfterSeconds: 365 * 24 * 3600 } },
  },
  { versionKey: false }
);

export default mongoose.model('AuditLog', auditLogSchema);