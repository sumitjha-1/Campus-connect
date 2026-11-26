import ApiError from '../utils/ApiError.js';

export default function errorHandler(err, req, res, next) {
  let status = 500;
  let message = 'Something went wrong';
  let details;

  if (err instanceof ApiError) {
    ({ status, message, details } = err);
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body too large';
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid value for ' + err.path;
  } else if (err.code === 11000) {
    status = 409;
    message = 'Already exists';
    details = Object.keys(err.keyPattern || {});
  }

  if (status >= 500) console.error(err);

  res.status(status).json({ error: { message, ...(details && { details }) } });
}