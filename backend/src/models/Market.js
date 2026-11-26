import mongoose from 'mongoose';
import { PLACE_IDS } from '../constants/places.js';

export const MARKET_CATS = ['books', 'electronics', 'cycles', 'lab', 'hostel', 'clothing', 'stationery', 'other'];
export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

const marketSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['sell', 'want'], required: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    cat: { type: String, enum: MARKET_CATS, required: true },
    price: { type: Number, required: true, min: 0, max: 1_000_000 },
    negotiable: { type: Boolean, default: false },
    cond: { type: String, enum: [...CONDITIONS, ''], default: '' },
    place: { type: String, enum: PLACE_IDS, required: true },
    desc: { type: String, trim: true, maxlength: 240, default: 'No description added.' },
    tags: { type: [{ type: String, trim: true, maxlength: 30 }], default: [], validate: (v) => v.length <= 5 },
    contact: { type: String, required: true, trim: true, maxlength: 80 },
    photo: { url: String, fileId: String },
    status: { type: String, enum: ['open', 'sold'], default: 'open' },
    soldAt: Date,
  },
  { timestamps: true }
);

marketSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Market', marketSchema);