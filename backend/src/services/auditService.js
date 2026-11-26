import AuditLog from '../models/AuditLog.js';

export function audit(action, { actor, target, ip, meta } = {}) {
  return AuditLog.create({ action, actor, target, ip, meta }).catch((e) => console.error('Audit log failed:', e.message));
}