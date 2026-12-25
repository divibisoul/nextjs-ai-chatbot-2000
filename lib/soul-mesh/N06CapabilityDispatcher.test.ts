import test from 'node:test';
import assert from 'node:assert/strict';
import { executeN06Capability, requiresN06MeshUserContext } from './N06CapabilityDispatcher';

test('N06 only requires user context for contextual Mesh capabilities', () => {
  assert.equal(requiresN06MeshUserContext('support.mesh'), false);
  assert.equal(requiresN06MeshUserContext('support.context'), false);
  assert.equal(requiresN06MeshUserContext('support.documents'), true);
  assert.equal(requiresN06MeshUserContext('support.artifacts'), true);
  assert.equal(requiresN06MeshUserContext('support.tool-execution'), true);
  assert.equal(requiresN06MeshUserContext('tool:createDocument'), true);
  assert.equal(requiresN06MeshUserContext('tool:getWeather'), true);
});


test('N06 external capability branch rejects missing source identity', async () => {
  await assert.rejects(
    executeN06Capability('external-capability-execution', {
      capability: 'neural_forge',
    }),
    /N06_EXTERNAL_SOURCE_REQUIRED/,
  );
});

test('N06 external capability branch rejects candidate sources before peer dispatch', async () => {
  await assert.rejects(
    executeN06Capability('external-capability-execution', {
      sourceId: 'EXT-TENSORFLOW',
      capability: 'neural_forge',
      payload: { prompt: 'must not be sent' },
    }),
    /N06_EXTERNAL_SOURCE_NOT_ACTIVATED/,
  );
});
