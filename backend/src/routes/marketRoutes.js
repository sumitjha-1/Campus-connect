import { Router } from 'express';
import { requireAuth, requireReady, requireApproved } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';
import { createLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import { createMarketSchema, updateMarketSchema } from '../validators/marketSchemas.js';
import { list, create, update, markSold, remove } from '../controllers/marketController.js';

const router = Router();

router.use(requireAuth, requireReady, requireApproved);
router.get('/', list);
router.post('/', createLimiter, uploadSingle('photo'), validate(createMarketSchema), create);
router.patch('/:id', validate(updateMarketSchema), update);
router.post('/:id/sold', markSold);
router.delete('/:id', remove);

export default router;