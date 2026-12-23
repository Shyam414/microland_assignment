// M1 – User (Organiser / Participant). Password stored only as a bcrypt hash.
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, trim: true },   // "U03"
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ['organiser', 'participant'], required: true },
    passwordHash: { type: String, required: true, select: false },       // never returned by default
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function toPublic() {
  return { userId: this.userId, name: this.name, email: this.email, role: this.role };
};

export default mongoose.model('User', userSchema);
