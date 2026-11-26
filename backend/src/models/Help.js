import mongoose from 'mongoose';
import { PLACE_IDS } from '../constants/places.js';

export const HELP_KINDS = ['borrow', 'travel', 'ride', 'notes', 'study', 'other'];
export const TRIP_KINDS = ['travel', 'ride'];
export const DESTS = [
  'Knowledge Park', 'Pari Chowk', 'Noida Sector 62', 'Botanical Garden Metro', 'Delhi (Kashmere Gate)',
  'New Delhi Station', 'IGI Airport', 'Greater Noida West', 'Somewhere else',
];

const helpSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: HELP_KINDS, required: true },
    mode: { type: String, enum: ['need', 'offer'], required: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    place: { type: String, enum: PLACE_IDS, required: true },
    desc: { type: String, trim: true, maxlength: 240, default: 'No details added.' },
    reward: { type: String, trim: true, maxlength: 40, default: '' },
    urgent: { type: Boolean, default: false },
    contact: { type: String, required: true, trim: true, maxlength: 80 },
    dest: { type: String, enum: [...DESTS, ''], default: '' },
    go: Date,
    seats: { type: Number, min: 0, max: 6, default: 0 },
    cost: { type: String, trim: true, maxlength: 30, default: '' },
    file: { type: String, trim: true, maxlength: 120, default: '' },
    participants: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
    status: { type: String, enum: ['open', 'done'], default: 'open' },
    doneAt: Date,
  },
  { timestamps: true }
);

helpSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Help', helpSchema);