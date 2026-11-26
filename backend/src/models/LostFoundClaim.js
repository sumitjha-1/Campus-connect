import mongoose from 'mongoose';

const claimSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'LostFound', required: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    whatLost: { type: String, required: true, trim: true, maxlength: 100 },
    whereLost: { type: String, required: true, trim: true, maxlength: 150 },
    lostAt: { type: Date, required: true },
    details: { type: String, required: true, trim: true, maxlength: 500 },
    extra: { type: String, trim: true, maxlength: 500, default: '' },
    // Set only by the backend after Gemini answers. Never accepted from the client.
    score: { type: Number, min: 0, max: 100 },
    explanation: { type: String, maxlength: 300 },
    aiStatus: { type: String, enum: ['scored', 'unavailable', 'skipped'], default: 'unavailable' },
    status: { type: String, enum: ['potential_match', 'under_review'], default: 'under_review' },
    photoShared: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One claim per person per item: stops "reword and retry until the score passes" guessing.
claimSchema.index({ item: 1, claimant: 1 }, { unique: true });
claimSchema.index({ item: 1, score: -1 });

export default mongoose.model('LostFoundClaim', claimSchema);