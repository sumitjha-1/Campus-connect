import ApiError from '../utils/ApiError.js';

export default (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new ApiError(403, 'You do not have access to this'));