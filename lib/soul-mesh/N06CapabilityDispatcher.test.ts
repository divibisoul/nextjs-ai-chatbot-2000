import test from 'node:test';
import assert from 'node:assert/strict';
import { requiresN06MeshUserContext, resolveN06ExternalCapabilityRequest } from '../soul-core/N06ExecutionPolicy';

test('N06 only requires user context for contextual Mesh capabilities', () => {
  assert.equal(requiresN06MeshUserContext('support.mesh'), false);
  assert.equal(requiresN06MeshUserContext('support.context'), false);
  assert.equal(requiresN06MeshUserContext('support.documents'), true);
  assert.equal(requiresN06MeshUserContext('support.artifacts'), true);
  assert.equal(requiresN06MeshUserContext('support.tool-execution'), true);
  assert.equal(requiresN06MeshUserContext('tool:createDocument'), true);
  assert.equal(requiresN06MeshUserContext('tool:getWeather'), true);
});

test('N06 external authorization rejects missing source identity before dispatch', () => {
  assert.throws(
    () => resolveN06ExternalCapabilityRequest({ capability: 'neural_forge' }),
    /N06_EXTERNAL_SOURCE_REQUIRED/,
  );
});

test('N06 external authorization rejects candidate sources before peer dispatch', () => {
  assert.throws(
    () => resolveN06ExternalCapabilityRequest({
      sourceId: 'EXT-TENSORFLOW',
      capability: 'neural_forge',
      payload: { prompt: 'must not be sent' },
    }),
    /N06_EXTERNAL_SOURCE_NOT_ACTIVATED/,
  );
});
