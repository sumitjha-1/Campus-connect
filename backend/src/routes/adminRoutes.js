import { Router } from 'express';
import { requireAuth, requireReady } from '../middleware/auth.js';
import requireRole from '../middleware/requireRole.js';
import validate from '../middleware/validate.js';
import { rejectSchema } from '../validators/verificationSchemas.js';
import { list, detail, approve, reject, syncEventsNow } from '../controllers/adminController.js';

const router = Router();

router.use(requireAuth, requireReady, requireRole('admin'));
router.get('/verifications', list);
router.get('/verifications/:id', detail);
router.post('/verifications/:id/approve', approve);
router.post('/verifications/:id/reject', validate(rejectSchema), reject);
router.post('/events/sync', syncEventsNow);

export default router;