import mongoose from 'mongoose';
import { connectDB } from '../src/config/database.js';
import { sendEventReminders } from '../src/services/eventSyncService.js';

await connectDB(process.env.MONGODB_URI);
console.log('Reminders sent to', await sendEventReminders(), 'student(s)');
await mongoose.connection.close();