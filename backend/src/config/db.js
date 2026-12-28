import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI environment variable is required to connect to MongoDB Atlas.');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
}
