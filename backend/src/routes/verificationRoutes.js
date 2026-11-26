import { Router } from 'express';
import { requireAuth, requireReady } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimit.js';
import { submitIdCard, getMine } from '../controllers/verificationController.js';

const router = Router();

router.use(requireAuth, requireReady);
router.get('/me', getMine);
router.post('/id-card', uploadLimiter, uploadSingle('idCard'), submitIdCard);

export default router;