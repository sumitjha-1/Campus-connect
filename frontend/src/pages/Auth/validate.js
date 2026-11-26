export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const isPhone = (v) => /^\+?\d{10,15}$/.test(v.replace(/[\s()-]/g, ''));
export const pwProblem = (v) =>
  v.length < 10 ? 'Use at least 10 characters'
  : v.length > 72 ? 'Use at most 72 characters'
  : !/[A-Za-z]/.test(v) ? 'Include at least one letter'
  : !/\d/.test(v) ? 'Include at least one number'
  : '';