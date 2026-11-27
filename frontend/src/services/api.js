const ROOT = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const BASE = `${ROOT}/api`;
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/verify-email', '/auth/resend-otp', '/auth/refresh', '/auth/forgot-password', '/auth/reset-password', '/auth/logout'];

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
  get fields() {
    const out = {};
    (this.details || []).forEach((d) => { if (d.field && !out[d.field]) out[d.field] = d.message; });
    return out;
  }
  get code() {
    return this.details?.find((d) => d.code)?.code;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'X-Requested-With': 'campus-connect' };
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: payload, credentials: 'include' });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error?.message || 'Something went wrong', data?.error?.details);
  return data;
}

let refreshing = null;
const refresh = () => (refreshing ||= request('/auth/refresh', { method: 'POST' }).finally(() => { refreshing = null; }));

export async function api(path, opts) {
  try {
    return await request(path, opts);
  } catch (err) {
    if (err.status !== 401 || NO_REFRESH.includes(path)) throw err;
    try {
      await refresh();
    } catch {
      window.dispatchEvent(new Event('auth:expired'));
      throw err;
    }
    return request(path, opts);
  }
}
