import { Router } from 'express';
import validate from '../middleware/validate.js';
import { requireAuth, requireReady, requireApproved } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';
import { registerLimiter, loginLimiter, otpLimiter, refreshLimiter, profileLimiter } from '../middleware/rateLimit.js';
import {
  registerSchema, verifyEmailSchema, resendSchema, loginSchema, forgotSchema, changePasswordSchema, resetSchema, preferencesSchema, profileSchema,
} from '../validators/authSchemas.js';
import {
  register, verifyEmail, resendOtp, login, refresh, logout, logoutAll, me, changePassword, forgotPassword, resetPassword, updatePreferences, updateProfile, activity,
} from '../controllers/authController.js';

const router = Router();

router.post('/register', registerLimiter, validate(registerSchema), register);
router.post('/verify-email', otpLimiter, validate(verifyEmailSchema), verifyEmail);
router.post('/resend-otp', otpLimiter, validate(resendSchema), resendOtp);
router.post('/login', loginLimiter, validate(loginSchema), login);
router.post('/refresh', refreshLimiter, refresh);
router.post('/logout', logout);
router.post('/logout-all', requireAuth, logoutAll);
router.get('/me', requireAuth, me);
router.patch('/preferences', requireAuth, validate(preferencesSchema), updatePreferences);
router.post('/change-password', requireAuth, loginLimiter, validate(changePasswordSchema), changePassword);
router.post('/forgot-password', otpLimiter, validate(forgotSchema), forgotPassword);
router.post('/reset-password', otpLimiter, validate(resetSchema), resetPassword);

// Profile edits do not need an approved ID, so a new student can fill in their profile straight away.
router.patch('/profile', requireAuth, requireReady, profileLimiter, uploadSingle('avatar'), validate(profileSchema), updateProfile);
router.get('/activity', requireAuth, requireReady, requireApproved, activity);

export default router;