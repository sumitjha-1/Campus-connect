import { Router } from 'express';
import { requireAuth, requireReady, requireApproved } from '../middleware/auth.js';
import { list, unreadCount, markRead } from '../controllers/notificationController.js';

const router = Router();

router.use(requireAuth, requireReady, requireApproved);
router.get('/', list);
router.get('/unread-count', unreadCount);
router.post('/:id/read', markRead);

export default router;