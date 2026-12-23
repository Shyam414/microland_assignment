// M3 – Registration = ticket. One per solo participant or per team.
import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
  {
    ticketId: { type: String, required: true, unique: true },     // "R001" (seeded) or "TKT-7F3K9Q"
    eventId: { type: String, required: true, index: true },
    leaderId: { type: String, required: true },
    memberIds: { type: [String], required: true, index: true },   // ALL members incl. leader
    teamName: { type: String, default: '' },
    status: { type: String, enum: ['CONFIRMED', 'CANCELLED'], default: 'CONFIRMED', index: true },
    cancelledAt: Date,
    checkedIn: { type: Boolean, default: false },
    checkedInAt: Date,
    checkedInBy: String,
  },
  { timestamps: true }
);

export default mongoose.model('Registration', registrationSchema);
