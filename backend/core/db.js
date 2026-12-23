// CORE – MongoDB connection (local or Atlas via MONGODB_URI)
import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/festflow';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log('MongoDB connected');
  } catch (err) {
    console.error(`\nCould not connect to MongoDB at ${uri.replace(/\/\/.*@/, '//***@')}`);
    console.error('Start MongoDB locally (brew services start mongodb-community) or set MONGODB_URI to your Atlas URI.\n');
    throw err;
  }
}
