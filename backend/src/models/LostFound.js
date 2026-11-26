import mongoose from 'mongoose';
import { PLACE_IDS } from '../constants/places.js';

export const LF_CATS = ['electronics', 'wallet', 'id', 'keys', 'books', 'clothing', 'bottle', 'other'];

// Private verification details written by the finder. select:false means NO normal query returns them.
// They are only loaded with .select('+verify') inside the claim logic.
const verifySchema = new mongoose.Schema(
  {
    itemName: { type: String, trim: true, maxlength: 60, default: '' },
    foundSpot: { type: String, trim: true, maxlength: 120, default: '' },
    marks: { type: String, trim: true, maxlength: 300, default: '' },
    contents: { type: String, trim: true, maxlength: 300, default: '' },
    labels: { type: String, trim: true, maxlength: 200, default: '' },
    other: { type: String, trim: true, maxlength: 240, default: '' },
  },
  { _id: false }
);

const lostFoundSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['lost', 'found'], required: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    cat: { type: String, enum: LF_CATS, required: true },
    place: { type: String, enum: PLACE_IDS, required: true },
    lat: Number,
    lng: Number,
    at: { type: Date, required: true },
    desc: { type: String, trim: true, maxlength: 240, default: 'No description added.' },
    tags: { type: [{ type: String, trim: true, maxlength: 30 }], default: [], validate: (v) => v.length <= 5 },
    reward: { type: String, trim: true, maxlength: 50, default: '' },
    contact: { type: String, required: true, trim: true, maxlength: 80 },
    photo: { url: String, fileId: String },
    // Found-item photos are private. Only the finder and users listed here can see the photo.
    photoSharedWith: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
    verify: { type: verifySchema, select: false },
    status: { type: String, enum: ['open', 'returned'], default: 'open' },
    returnedAt: Date,
  },
  { timestamps: true }
);

lostFoundSchema.index({ status: 1, at: -1 });

export default mongoose.model('LostFound', lostFoundSchema);