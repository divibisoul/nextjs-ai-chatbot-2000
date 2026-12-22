import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import adapterModule from '../lib/soul-mesh/N06PeerAdapter.ts';
import * as hmacModule from '../lib/soul-mesh/SoulMeshHmac.ts';
import * as protocolModule from '../lib/soul-mesh/SoulMeshProtocol.ts';
const adapter = adapterModule.default ?? adapterModule;
const { sendFromN06, createN06Request, signN07Request } = adapter;
const hmac = hmacModule.default ?? hmacModule;
const protocol = protocolModule.default ?? protocolModule;
const { createSoulMeshNonce } = hmac;
if (typeof sendFromN06 !== 'function') throw new Error('N06_ADAPTER_EXPORT_NOT_FOUND');

const endpoint = process.env.SOUL_MESH_N07_URL?.trim();
const secret = process.env.SOUL_MESH_HMAC_SECRET?.trim();
if (!endpoint) throw new Error('SOUL_MESH_N07_URL_REQUIRED');
if (!secret || Buffer.byteLength(secret, 'utf8') < 32) throw new Error('SOUL_MESH_HMAC_SECRET_TOO_SHORT');

const operationId = randomUUID();
// Capture the exact live wire response before adapter validation so protocol-shape failures are diagnosable.
const diagnosticNonce = createSoulMeshNonce();
const diagnosticMessage = createN06Request('N07', 'mesh.ping', { probe: 'n06-n07-wire-diagnostic' }, randomUUID());
diagnosticMessage.nonce = diagnosticNonce;
diagnosticMessage.meta = { ...diagnosticMessage.meta, nonce: diagnosticNonce };
const normalizedEndpoint = endpoint.endsWith('/') ? endpoint.slice(0, -1) : endpoint;
const diagnosticResponse = await fetch(`${normalizedEndpoint}/api/soul-mesh`, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    'x-soul-mesh-nonce': diagnosticNonce,
    'x-soul-mesh-hmac': signN07Request(diagnosticMessage, secret, diagnosticNonce),
  },
  body: JSON.stringify(diagnosticMessage),
  signal: AbortSignal.timeout(5000),
});
const diagnosticBody = await diagnosticResponse.json().catch(() => null);
if (diagnosticBody?.protocol !== protocol.SOUL_MESH_PROTOCOL) {
  throw new Error(`N07_WIRE_RESPONSE_PROTOCOL_MISMATCH status=${diagnosticResponse.status} body=${JSON.stringify(diagnosticBody)}`);
}
const ping = await sendFromN06(
  'N07',
  'mesh.ping',
  { probe: 'n06-n07-real-process', operationId },
  5000,
  operationId,
  operationId,
  0,
);
assert.equal(ping?.ok, true, 'N07 must acknowledge a real authenticated Mesh ping');
assert.equal(ping?.nucleus, 'N07', 'N07 must identify itself in the actual response');
assert.equal(ping?.contractVersion, '1.1.0', 'N07 must answer with the canonical contract version');

const health = await sendFromN06(
  'N07',
  'mesh.health',
  { probe: 'n06-n07-signed-health' },
  5000,
  randomUUID(),
  operationId,
  0,
);
assert.equal(health?.ok, true, 'N07 must answer an authenticated mesh.health request');
assert.equal(health?.nucleus, 'N07', 'N07 health must identify its own nucleus');
assert.equal(health?.status, 'online', 'N07 health must report the live runtime as online');

const description = await sendFromN06(
  'N07',
  'mesh.describe',
  { probe: 'n06-n07-real-process-capability-discovery' },
  5000,
  randomUUID(),
  operationId,
  0,
);
assert.equal(description?.nucleus, 'N07', 'N07 capability discovery must reach the live N07 service');
assert.ok(Array.isArray(description?.operations), 'N07 must expose the live engine operation registry');
assert.ok(Array.isArray(description?.transports) && description.transports.includes('HTTP'));

const neuralOperation = 'neural.forward@1.0.0';
assert.ok(description.operations.includes(neuralOperation), 'N07 must advertise the native neural capability before execution');
const neuralResult = await sendFromN06(
  'N07',
  neuralOperation,
  { values: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8] },
  5000,
  randomUUID(),
  operationId,
  0,
);
assert.ok(Array.isArray(neuralResult?.values), 'N07 native neural execution must return a numeric vector in payload.values');
assert.ok(neuralResult.values.length > 0 && neuralResult.values.every(Number.isFinite), 'N07 native neural execution must return finite numeric output');

console.log('N06_N07_REAL_PROCESS_E2E_PASS', JSON.stringify({
  transport: 'HTTP',
  requestAuthentication: 'HMAC-SHA256',
  responseAuthentication: 'N07-Go-legacy-HMAC-verified',
  ping: ping?.nucleus,
  health: health?.status,
  describe: description?.nucleus,
  nativeCapability: neuralOperation,
  nativeOutputDimensions: neuralResult.values.length,
  operationId,
}));
