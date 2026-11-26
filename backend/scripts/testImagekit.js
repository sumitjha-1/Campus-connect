import { urlEndpoint } from '../src/config/imagekit.js';
import { uploadPrivate, signedUrl, deleteFile } from '../src/services/imagekitService.js';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

try {
  const f = await uploadPrivate(PNG, `test-${Date.now()}.png`, '/campus-connect/test');
  console.log('uploaded:', f.filePath);
  console.log('signed URL status:  ', (await fetch(signedUrl(f.filePath))).status, '(expect 200)');
  console.log('unsigned URL status:', (await fetch(urlEndpoint() + f.filePath)).status, '(expect 401 or 403, NOT 200)');
  console.log('deleted:', await deleteFile(f.fileId), '(expect true)');
} catch (err) {
  console.error('Test failed:', err.message);
  process.exitCode = 1;
}