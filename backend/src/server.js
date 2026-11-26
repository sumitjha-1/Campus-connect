import mongoose from 'mongoose';
import cron from 'node-cron';
import { createApp } from './app.js';
import { connectDB } from './config/database.js';
import { syncEvents, sendEventReminders } from './services/eventSyncService.js';

const { NODE_ENV = 'development', PORT = 5000, CLIENT_ORIGIN, MONGODB_URI, EVENT_SYNC = 'on' } = process.env;

const missing = ['CLIENT_ORIGIN', 'MONGODB_URI'].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}
if (MONGODB_URI.includes('<')) {
  console.error('MONGODB_URI still contains placeholder text. Put your real Atlas connection string in .env');
  process.exit(1);
}

async function main() {
  await connectDB(MONGODB_URI);
  const app = createApp({ clientOrigin: CLIENT_ORIGIN, isProd: NODE_ENV === 'production' });
  const server = app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));

  if (EVENT_SYNC !== 'off') {
    const fail = (label) => (err) => console.error(`${label} failed:`, err.message);
    syncEvents().catch(fail('Event sync'));
    cron.schedule('0 */6 * * *', () => syncEvents().catch(fail('Event sync')), { timezone: 'Asia/Kolkata' });
    cron.schedule('0 8 * * *', () => sendEventReminders().catch(fail('Event reminders')), { timezone: 'Asia/Kolkata' });
  }

  const stop = () => server.close(async () => { await mongoose.connection.close(); process.exit(0); });
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  process.exit(1);
});