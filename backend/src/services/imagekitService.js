import { toFile } from '@imagekit/nodejs';
import { getImageKit, urlEndpoint } from '../config/imagekit.js';
import ApiError from '../utils/ApiError.js';

export async function uploadPrivate(buffer, fileName, folder) {
  try {
    const res = await getImageKit().files.upload({
      file: await toFile(buffer, fileName),
      fileName,
      folder,
      isPrivateFile: true,
      useUniqueFileName: false,
    });
    return { fileId: res.fileId, filePath: res.filePath };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.error('ImageKit upload failed:', err.status || '', err.message);
    throw new ApiError(502, 'Could not upload the image. Please try again.');
  }
}
export async function uploadPublic(buffer, fileName, folder) {
  try {
    const res = await getImageKit().files.upload({
      file: await toFile(buffer, fileName),
      fileName,
      folder,
      useUniqueFileName: false,
    });
    return { fileId: res.fileId, url: res.url };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.error('ImageKit upload failed:', err.status || '', err.message);
    throw new ApiError(502, 'Could not upload the image. Please try again.');
  }
}
export function signedUrl(filePath, expiresIn = 300) {
  return getImageKit().helper.buildSrc({ urlEndpoint: urlEndpoint(), src: filePath, signed: true, expiresIn });
}

export async function deleteFile(fileId) {
  try {
    await getImageKit().files.delete(fileId);
    return true;
  } catch (err) {
    console.error('ImageKit delete failed:', err.message);
    return false;
  }
}