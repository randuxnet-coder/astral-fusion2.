// Server-only HMAC signing helpers for the dormant E4 approval policy.
// Inject the key ring from a secret manager; never expose it to browser code.
import { createHmac, timingSafeEqual } from 'node:crypto';

const SIGNED_FIELDS = Object.freeze([
  'approvalId','eventId','actorId','actionDigest','quoteId','currency',
  'estimatedCostMicros','userBudgetCapMicros','confirmed','costDisclosed',
  'capDisclosed','createdAt','expiresAt','keyVersion'
]);

function canonicalPayload(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
  const payload = {};
  for (const field of SIGNED_FIELDS) {
    if (!Object.hasOwn(record, field)) return null;
    payload[field] = record[field];
  }
  if (typeof payload.approvalId !== 'string' || !payload.approvalId ||
      typeof payload.eventId !== 'string' || !payload.eventId ||
      typeof payload.actorId !== 'string' || !payload.actorId ||
      typeof payload.actionDigest !== 'string' || !payload.actionDigest ||
      typeof payload.quoteId !== 'string' || !payload.quoteId ||
      payload.currency !== 'EUR' ||
      !Number.isSafeInteger(payload.estimatedCostMicros) || payload.estimatedCostMicros <= 0 ||
      !Number.isSafeInteger(payload.userBudgetCapMicros) || payload.userBudgetCapMicros <= 0 ||
      payload.confirmed !== true || payload.costDisclosed !== true || payload.capDisclosed !== true ||
      !Number.isSafeInteger(payload.createdAt) || !Number.isSafeInteger(payload.expiresAt) ||
      payload.expiresAt <= payload.createdAt ||
      typeof payload.keyVersion !== 'string' || !payload.keyVersion) return null;
  return JSON.stringify(payload);
}

function usableSecret(entry) {
  if (!entry || !['active','verify-only'].includes(entry.status)) return null;
  const secret = entry.secret;
  const bytes = Buffer.isBuffer(secret) ? secret : typeof secret === 'string' ? Buffer.from(secret, 'utf8') : null;
  return bytes && bytes.length >= 32 ? bytes : null;
}

function mac(secret, payload) {
  return createHmac('sha256', secret).update(payload, 'utf8').digest();
}

export function signApprovalRecord(record, keyRing) {
  try {
    if (!keyRing || typeof keyRing.activeKeyVersion !== 'string') return null;
    const entry = keyRing.keys?.[keyRing.activeKeyVersion];
    if (!entry || entry.status !== 'active') return null;
    const secret = usableSecret(entry);
    const signedRecord = { ...record, keyVersion: keyRing.activeKeyVersion };
    const payload = canonicalPayload(signedRecord);
    if (!secret || !payload) return null;
    return Object.freeze({ ...signedRecord, signature: mac(secret, payload).toString('base64url') });
  } catch {
    return null;
  }
}

export function verifyApprovalSignature(record, keyRing, now = Date.now()) {
  try {
    const payload = canonicalPayload(record);
    if (!payload || !keyRing || !Number.isSafeInteger(now)) return false;
    const entry = keyRing.keys?.[record.keyVersion];
    const secret = usableSecret(entry);
    if (!secret) return false;
    if (entry.status === 'verify-only' &&
        (!Number.isSafeInteger(entry.verifyUntil) || entry.verifyUntil <= now)) return false;
    if (entry.status === 'active' && keyRing.activeKeyVersion !== record.keyVersion) return false;
    if (typeof record.signature !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(record.signature)) return false;
    const supplied = Buffer.from(record.signature, 'base64url');
    const expected = mac(secret, payload);
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  } catch {
    return false;
  }
}
