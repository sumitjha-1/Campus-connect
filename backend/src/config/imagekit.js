import ImageKit from '@imagekit/nodejs';
import ApiError from '../utils/ApiError.js';

let client;

export function getImageKit() {
  const { IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT } = process.env;
  if (!IMAGEKIT_PRIVATE_KEY || !IMAGEKIT_URL_ENDPOINT) throw new ApiError(503, 'Image storage is not configured');
  client ||= new ImageKit({ privateKey: IMAGEKIT_PRIVATE_KEY, timeout: 30_000 });
  return client;
}

export const urlEndpoint = () => process.env.IMAGEKIT_URL_ENDPOINT.replace(/\/$/, '');