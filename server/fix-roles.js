import mongoose from 'mongoose';
import User from './src/models/User.js';
import dotenv from 'dotenv';
dotenv.config();

const fixDb = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    const adminRes = await User.findOneAndUpdate(
      { email: 'admin@civicconnect.ai' },
      { role: 'admin' },
      { new: true }
    );
    console.log('Admin user updated:', adminRes?.email, adminRes?.role);

    console.log('Done fixing roles!');
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

fixDb();
