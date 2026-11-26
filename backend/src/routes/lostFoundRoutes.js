import { Router } from 'express';
import { requireAuth, requireReady, requireApproved } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';
import { createLimiter, claimLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import { createLostFoundSchema, updateLostFoundSchema, createClaimSchema, sharePhotoSchema } from '../validators/lostFoundSchemas.js';
import { list, create, update, markReturned, remove, createClaim, myClaim, ownerClaims, sharePhoto } from '../controllers/lostFoundController.js';

const router = Router();

router.use(requireAuth, requireReady, requireApproved);
router.get('/', list);
router.post('/', createLimiter, uploadSingle('photo'), validate(createLostFoundSchema), create);
router.patch('/:id', validate(updateLostFoundSchema), update);
router.post('/:id/return', markReturned);
router.delete('/:id', remove);

router.post('/:id/claims', claimLimiter, validate(createClaimSchema), createClaim);
router.get('/:id/claims', ownerClaims);
router.get('/:id/claims/mine', myClaim);
router.post('/:id/claims/:claimId/photo', validate(sharePhotoSchema), sharePhoto);

export default router;