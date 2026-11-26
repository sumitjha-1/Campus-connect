import ApiError from '../utils/ApiError.js';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

export default function csrfGuard(clientOrigin) {
  return (req, res, next) => {
    if (SAFE.has(req.method)) return next();
    const origin = req.get('origin');
    if (origin && origin !== clientOrigin) return next(new ApiError(403, 'Request blocked'));
    if (req.get('x-requested-with') !== 'campus-connect') return next(new ApiError(403, 'Request blocked'));
    next();
  };
}