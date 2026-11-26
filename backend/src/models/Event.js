import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['event', 'notice'], required: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    href: { type: String, required: true, maxlength: 250 },
    date: { type: String, required: true, match: /^\d{2}-\d{2}-\d{4}$/ },
    dateValue: { type: Date, required: true },
    org: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

eventSchema.index({ kind: 1, href: 1, title: 1 }, { unique: true });
eventSchema.index({ kind: 1, dateValue: -1 });
eventSchema.index({ date: 1 });

export default mongoose.model('Event', eventSchema);