import test from 'node:test';
import assert from 'node:assert/strict';
import { delegateN06ExternalCapability } from './N06ExternalCapabilityBridge';

test('N06 external capability bridge requires correlation', async () => {
  await assert.rejects(
    delegateN06ExternalCapability({ sourceId: 'EXT-SUPERAGI-WORKFLOWS', capability: 'strategic_planning', correlationId: ' ' }),
    /N06_EXTERNAL_CORRELATION_REQUIRED/,
  );
});


test('N06 external bridge refuses catalog candidates even when a mapping is proposed', async () => {
  await assert.rejects(
    delegateN06ExternalCapability({
      sourceId: 'EXT-TENSORFLOW',
      capability: 'neural_forge',
      correlationId: 'corr-1',
    }),
    /N06_EXTERNAL_SOURCE_NOT_ACTIVATED/,
  );
});
