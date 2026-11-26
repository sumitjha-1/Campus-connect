import { Router } from 'express';
import { requireAuth, requireReady, requireApproved } from '../middleware/auth.js';
import { messageLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import { startSchema, sendSchema } from '../validators/messageSchemas.js';
import { start, list, unreadCount, messages, send } from '../controllers/conversationController.js';

const router = Router();

router.use(requireAuth, requireReady, requireApproved);
router.get('/', list);
router.get('/unread-count', unreadCount);
router.post('/', messageLimiter, validate(startSchema), start);
router.get('/:id/messages', messages);
router.post('/:id/messages', messageLimiter, validate(sendSchema), send);

export default router;