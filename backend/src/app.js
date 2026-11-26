import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import csrfGuard from './middleware/csrf.js';
import authRoutes from './routes/authRoutes.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import verificationRoutes from './routes/verificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import lostFoundRoutes from './routes/lostFoundRoutes.js';
import savedRoutes from './routes/savedRoutes.js';
import conversationRoutes from './routes/conversationRoutes.js';
import marketRoutes from './routes/marketRoutes.js';
import helpRoutes from './routes/helpRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import alumniRoutes from './routes/alumniRoutes.js';
import alumniDirectoryRoutes from './routes/alumniDirectoryRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

export function createApp({ clientOrigin, isProd }) {
  const app = express();

  app.disable('x-powered-by');
  if (isProd) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({ origin: clientOrigin, credentials: true }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use(csrfGuard(clientOrigin));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/verification', verificationRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/lost-found', lostFoundRoutes);
  app.use('/api/saved', savedRoutes);
  app.use('/api/conversations', conversationRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/market', marketRoutes);
  app.use('/api/help', helpRoutes);
  app.use('/api/events', eventRoutes);
    app.use('/api/jobs', jobRoutes);
  app.use('/api/alumni-posts', alumniRoutes);
    app.use('/api/alumni', alumniDirectoryRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}