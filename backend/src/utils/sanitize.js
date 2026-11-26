// Only these user fields are ever shown to other students. Never email or phone.
export const PROFILE_FIELDS = 'name avatar course year';
export const avatarOf = (u) => u?.avatar?.url || '';
export const courseLine = (u) => [u?.course, u?.year].filter(Boolean).join(', ');

export const normalizeEmail = (v) => String(v ?? '').trim().toLowerCase();

export function normalizePhone(v) {
  const s = String(v ?? '').replace(/[\s()-]/g, '');
  if (/^[6-9]\d{9}$/.test(s)) return `+91${s}`;
  if (/^91[6-9]\d{9}$/.test(s)) return `+${s}`;
  if (/^\+[1-9]\d{9,14}$/.test(s)) return s;
  return null;
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);