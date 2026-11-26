import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    refType: { type: String, enum: ['lostfound', 'market', 'help', 'alumni'], required: true },
    refId: { type: mongoose.Schema.Types.ObjectId, required: true },
    itemTitle: { type: String, maxlength: 80 },
    participants: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], validate: (v) => v.length === 2 },
    pairKey: { type: String, required: true },
    initiator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lastMessageAt: Date,
    lastSender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lastText: { type: String, maxlength: 120 },
    reads: { type: mongoose.Schema.Types.Mixed, default: {} },
    notified: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, minimize: false }
);

conversationSchema.index({ refType: 1, refId: 1, pairKey: 1 }, { unique: true });
conversationSchema.index({ participants: 1, lastMessageAt: -1 });

export default mongoose.model('Conversation', conversationSchema);