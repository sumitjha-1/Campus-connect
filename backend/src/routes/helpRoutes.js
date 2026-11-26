import { Router } from 'express';
import { requireAuth, requireReady, requireApproved } from '../middleware/auth.js';
import { createLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import { createHelpSchema, updateHelpSchema } from '../validators/helpSchemas.js';
import { list, create, update, join, markDone, remove } from '../controllers/helpController.js';

const router = Router();

router.use(requireAuth, requireReady, requireApproved);
router.get('/', list);
router.post('/', createLimiter, validate(createHelpSchema), create);
router.patch('/:id', validate(updateHelpSchema), update);
router.post('/:id/join', createLimiter, join);
router.post('/:id/done', markDone);
router.delete('/:id', remove);

export default router;