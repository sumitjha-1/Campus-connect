import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp']);

const parser = multer({
  storage: multer.memoryStorage(),
    limits: { fileSize: MAX_BYTES, files: 1, fields: 20 },
  fileFilter: (req, file, cb) =>
    ALLOWED.has(file.mimetype) ? cb(null, true) : cb(new ApiError(400, 'Upload a JPG, PNG or WebP image')),
});

export const uploadSingle = (field) => (req, res, next) =>
  parser.single(field)(req, res, (err) => {
    if (!err) return next();
    if (err instanceof ApiError) return next(err);
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(413, 'Image is too large. The maximum size is 5 MB.'));
    if (err instanceof multer.MulterError) return next(new ApiError(400, 'Invalid upload'));
    next(err);
  });

export function sniffImage(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}