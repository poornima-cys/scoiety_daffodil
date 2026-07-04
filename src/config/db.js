import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load env vars
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/society_maintenance';

export async function connectDB() {
  try {
    console.log('Connecting to MongoDB at:', MONGODB_URI);
    
    mongoose.connection.on('connected', () => {
      console.log('Mongoose connected to DB successfully.');
    });

    mongoose.connection.on('error', (err) => {
      console.error('Mongoose connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('Mongoose disconnected from DB.');
    });

    await mongoose.connect(MONGODB_URI);
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
}

export default connectDB;
