import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

function assertHmacSecret(secret: string): void {
  if (Buffer.byteLength(secret, 'utf8') < 32) throw new Error('SOUL_MESH_HMAC_SECRET_TOO_SHORT');
}
import type { SoulMeshMessage } from './SoulMeshProtocol';

const MAX_CLOCK_SKEW_MS = 30_000;

const encoder = new TextEncoder();

function compareUtf8(left: string, right: string): number {
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  const length = Math.min(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return a.length - b.length;
}

function canonicalGoString(value: string): string {
  const encoded = JSON.stringify(value);
  if (encoded === undefined) throw new Error('N06_GO_JSON_STRING_INVALID');
  return encoded
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function canonicalGoValue(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'string') return canonicalGoString(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('N06_GO_JSON_NUMBER_INVALID');
    return Object.is(value, -0) ? '-0' : JSON.stringify(value);
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (Array.isArray(value)) {
    return `[${value.map(item => item === undefined ? 'null' : canonicalGoValue(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record)
      .filter(key => record[key] !== undefined)
      .sort(compareUtf8);
    return `{${keys.map(key => `${canonicalGoString(key)}:${canonicalGoValue(record[key])}`).join(',')}}`;
  }
  throw new Error('N06_GO_JSON_VALUE_UNSUPPORTED');
}

export function canonicalModernMeshRequest(message: SoulMeshMessage, nonce: string): string {
  if (!Number.isSafeInteger(message.timestamp)) throw new Error('N06_GO_INT64_OUT_OF_RANGE');
  const fields: ReadonlyArray<readonly [string, unknown]> = [
    ['protocol', message.protocol],
    ['contractVersion', message.contractVersion],
    ['id', message.id],
    ['correlationId', message.correlationId],
    ['source', message.source],
    ['target', message.target],
    ['kind', message.kind],
    ['capability', message.capability?.trim() ?? ''],
    ['payload', message.payload],
    ['timestamp', message.timestamp],
    ['transport', message.meta?.transport ?? null],
    ['meta', message.meta ?? null],
    ['nonce', nonce],
  ];
  return `{${fields.map(([key, value]) => key === 'timestamp'
    ? `${canonicalGoString(key)}:${String(value)}`
    : `${canonicalGoString(key)}:${canonicalGoValue(value)}`).join(',')}}`;
}

function canonicalize(message: SoulMeshMessage, nonce: string): string {
  return canonicalModernMeshRequest(message, nonce);
}

export function createSoulMeshNonce(): string {
  return randomBytes(24).toString('base64url');
}

export function signSoulMeshMessage(
  message: SoulMeshMessage,
  secret: string,
  nonce: string,
): string {
  if (!secret) throw new Error('SOUL_MESH_HMAC_SECRET_MISSING');
  assertHmacSecret(secret);
  return createHmac('sha256', secret)
    .update(canonicalize(message, nonce), 'utf8')
    .digest('hex');
}

export function verifySoulMeshMessage(
  message: SoulMeshMessage,
  secret: string,
  nonce: string,
  hmac: string,
  now = Date.now(),
): boolean {
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32 || !nonce || !hmac || !Number.isFinite(message.timestamp)) return false;
  if (Math.abs(now - message.timestamp) > MAX_CLOCK_SKEW_MS) return false;
  try {
    const expected = signSoulMeshMessage(message, secret, nonce);
    if (!/^[0-9a-f]{64}$/i.test(hmac)) return false;
    const actual = Buffer.from(hmac, 'hex');
    const wanted = Buffer.from(expected, 'hex');
    return actual.length === wanted.length && timingSafeEqual(actual, wanted);
  } catch {
    return false;
  }
}

export function signSoulMeshResponse(
  request: SoulMeshMessage,
  payload: unknown,
  kind: 'response' | 'error',
  secret: string,
): { message: SoulMeshMessage; nonce: string; hmac: string } {
  if (!secret) throw new Error('SOUL_MESH_HMAC_SECRET_MISSING');
  assertHmacSecret(secret);
  const nonce = createSoulMeshNonce();
  const message: SoulMeshMessage = {
    protocol: 'soul-mesh/1',
    contractVersion: '1.1.0',
    id: randomUUID(),
    correlationId: request.correlationId,
    source: request.target,
    target: request.source,
    kind,
    capability: request.capability,
    payload,
    timestamp: Date.now(),
    transport: request.transport ?? 'HTTP',
    nonce,
    meta: {
      ...(request.meta ?? {}),
      runtime: 'nextjs-ai-chatbot-2000',
      transport: request.transport ?? 'HTTP',
      encoding: request.meta?.encoding ?? 'json',
      version: '1.1.0',
      nonce,
      traceId: request.meta?.traceId ?? request.correlationId,
    },
  };
  const hmac = signSoulMeshMessage(message, secret, nonce);
  // Carry the signature in the envelope that is sent over Mesh, while keeping
  // the signature field excluded from canonicalization to avoid self-reference.
  message.hmac = hmac;
  return { message, nonce, hmac };
}

export function verifySoulMeshResponse(
  request: SoulMeshMessage,
  response: SoulMeshMessage,
  secret: string,
  now = Date.now(),
): boolean {
  const nonce = String(response.nonce ?? response.meta?.nonce ?? '').trim();
  const hmac = String(response.hmac ?? '').trim();
  if (!nonce || !hmac) return false;
  if (response.source !== request.target || response.target !== request.source) return false;
  if (response.correlationId !== request.correlationId) return false;
  if (response.kind !== 'response' && response.kind !== 'error') return false;
  return verifySoulMeshMessage(response, secret, nonce, hmac, now);
}
