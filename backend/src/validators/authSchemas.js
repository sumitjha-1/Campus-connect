import { z } from 'zod';
import { normalizePhone } from '../utils/sanitize.js';


const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);
const phone = z.string().trim().refine((v) => normalizePhone(v) !== null, 'Enter a valid phone number').transform(normalizePhone);
const code = z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code');
const password = z.string()
  .min(10, 'Use at least 10 characters')
  .max(72, 'Use at most 72 characters')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/\d/, 'Include at least one number');

const match = (d) => d.newPassword === d.confirmPassword;
const mismatch = { message: 'Passwords do not match', path: ['confirmPassword'] };

export const registerSchema = z
  .object({ name: z.string().trim().min(2, 'Enter your full name').max(80), email, phone, password, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, mismatch);

export const verifyEmailSchema = z.object({ email, code });
export const resendSchema = z.object({ email });
export const loginSchema = z.object({ identifier: z.string().trim().min(3).max(254), password: z.string().min(1).max(200) });
export const forgotSchema = z.object({ email });

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1).max(200), newPassword: password, confirmPassword: z.string() })
  .refine(match, mismatch);

export const resetSchema = z
  .object({ email, code, newPassword: password, confirmPassword: z.string() })
  .refine(match, mismatch);

export const preferencesSchema = z.object({ notifyNewPosts: z.boolean() });

// Profile edit. z.object() drops every key not listed here (role, email, verificationStatus...),
// so unknown or protected fields can never reach the database. Empty strings are allowed to clear a field.
export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80).optional(),
  bio: z.string().trim().max(200, 'Keep your bio under 200 characters').optional(),
  course: z.string().trim().max(60).optional(),
  department: z.string().trim().max(60).optional(),
  year: z.enum(['1st year', '2nd year', '3rd year', '4th year', '5th year', 'Alumnus', '']).optional(),
  removeAvatar: z.preprocess((v) => v === true || v === 'true', z.boolean()).optional(),
});