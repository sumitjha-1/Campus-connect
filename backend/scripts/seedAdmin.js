import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../src/models/User.js';
import { connectDB } from '../src/config/database.js';

const email = (process.env.ADMIN_EMAIL || 'sumitjhaairibh@gmail.com').trim().toLowerCase();
const password = process.env.ADMIN_INITIAL_PASSWORD;

async function run() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing');
  if (!password || password.length < 12) throw new Error('Set ADMIN_INITIAL_PASSWORD in .env (at least 12 characters)');

  await connectDB(process.env.MONGODB_URI);

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') throw new Error(`${email} already exists as a normal user. Resolve this manually; nothing was changed.`);
    console.log('Admin already exists. Nothing changed.');
    return;
  }

  await User.create({
    name: 'Campus Connect Admin',
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'admin',
    emailVerified: true,
    verificationStatus: 'approved',
    mustChangePassword: true,
  });
  console.log(`Admin created: ${email} (must change password on first login)`);
}

run()
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => mongoose.connection.close());