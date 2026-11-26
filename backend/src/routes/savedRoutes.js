import { Router } from 'express';
import { requireAuth, requireReady } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { savedSchema } from '../validators/savedSchemas.js';
import { list, add, remove } from '../controllers/savedController.js';

const router = Router();

router.use(requireAuth, requireReady);
router.get('/:type', list);
router.put('/:type', validate(savedSchema), add);
router.delete('/:type', validate(savedSchema), remove);

export default router;