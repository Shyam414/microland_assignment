// M2 – Event (M4 creates/edits, everyone reads)
import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true, trim: true },  // "EV11"
    name: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: 'General' },
    date: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.'] },
    startTime: { type: String, required: true, match: [/^\d{2}:\d{2}$/, 'Start time must be HH:MM.'] },
    endTime: { type: String, required: true, match: [/^\d{2}:\d{2}$/, 'End time must be HH:MM.'] },
    venue: { type: String, trim: true, default: '' },
    capacity: { type: Number, required: true, min: [1, 'Capacity must be at least 1.'] },
    teamSizeMin: { type: Number, default: 1, min: 1 },
    teamSizeMax: { type: Number, default: 1, min: 1 },
    feeInr: { type: Number, default: 0, min: 0 },
    description: { type: String, default: '' },
    socialPost: { type: String, default: '' },
    createdBy: { type: String },
  },
  { timestamps: true }
);

eventSchema.pre('validate', function check(next) {
  if (this.teamSizeMax < this.teamSizeMin) this.invalidate('teamSizeMax', 'Max team size must be at least the min team size.');
  if (this.startTime && this.endTime && this.startTime >= this.endTime) this.invalidate('endTime', 'End time must be after start time.');
  next();
});

export default mongoose.model('Event', eventSchema);
