import mongoose from 'mongoose';

const savedItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['lostfound', 'market', 'help', 'event'], required: true },
    itemKey: { type: String, required: true, maxlength: 300 },
  },
  { timestamps: true }
);

savedItemSchema.index({ user: 1, type: 1, itemKey: 1 }, { unique: true });

export default mongoose.model('SavedItem', savedItemSchema);