import { Router } from 'express';
import { requireAuth, requireReady, requireApproved } from '../middleware/auth.js';
import requireRole from '../middleware/requireRole.js';
import { createLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import { createAlumnusSchema } from '../validators/jobSchemas.js';
import { rejectSchema } from '../validators/verificationSchemas.js';
import { list, pending, create, approve, reject, remove } from '../controllers/alumniDirectoryController.js';

const router = Router();

router.use(requireAuth, requireReady, requireApproved);
router.get('/', list);
router.get('/pending', requireRole('admin'), pending);
router.post('/', createLimiter, validate(createAlumnusSchema), create);
router.post('/:id/approve', requireRole('admin'), approve);
router.post('/:id/reject', requireRole('admin'), validate(rejectSchema), reject);
router.delete('/:id', remove);

export default router;