import { Router } from 'express';
import { requireAuth, requireReady, requireApproved } from '../middleware/auth.js';
import { createLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import { createAlumniSchema } from '../validators/jobSchemas.js';
import { list, create, remove } from '../controllers/alumniController.js';

const router = Router();

router.use(requireAuth, requireReady, requireApproved);
router.get('/', list);
router.post('/', createLimiter, validate(createAlumniSchema), create);
router.delete('/:id', remove);

export default router;