import test from 'node:test';
import assert from 'node:assert/strict';
import {
  N06_EXTERNAL_CAPABILITY_SOURCES,
  getN06ExternalCapabilityCandidates,
  canonicalN02CapabilityForExternalSource,
} from './N06ExternalCapabilitySources';

test('external capability source catalog is deterministic and unique', () => {
  assert.ok(N06_EXTERNAL_CAPABILITY_SOURCES.length >= 20);

  const ids = N06_EXTERNAL_CAPABILITY_SOURCES.map((source) => source.id);
  assert.equal(new Set(ids).size, ids.length);

  for (const source of N06_EXTERNAL_CAPABILITY_SOURCES) {
    assert.ok(source.status === 'candidate' || source.status === 'adapter-bound');
    assert.ok(source.sourceRepository.trim());
    assert.ok(source.capability.trim());
    assert.ok(source.targetNuclei.length > 0);
  }
});

test('external capability discovery never exposes a non-candidate execution state', () => {
  const matches = getN06ExternalCapabilityCandidates('DeerFlow');
  assert.ok(matches.length >= 3);
  assert.ok(matches.every((source) => source.status === 'candidate'));
});

test('external capability discovery is case-insensitive', () => {
  const upper = getN06ExternalCapabilityCandidates('RIVER');
  const lower = getN06ExternalCapabilityCandidates('river');
  assert.deepEqual(
    upper.map((source) => source.id),
    lower.map((source) => source.id),
  );
});


test('proposed N02 mappings do not activate sources still marked candidate', () => {
  const mappedCandidates = [
    'EXT-DEERFLOW-TOOL-SEARCH',
    'EXT-DEERFLOW-MCP',
    'EXT-SUPERAGI-TOOLKITS',
    'EXT-SUPERAGI-WORKFLOWS',
    'EXT-SUPERPOWERS-SKILLS',
    'EXT-ECC-SKILLS',
    'EXT-GRAPH4NLP',
    'EXT-TENSORFLOW',
  ];
  for (const sourceId of mappedCandidates) {
    const source = N06_EXTERNAL_CAPABILITY_SOURCES.find((entry) => entry.id === sourceId);
    assert.equal(source?.status, 'candidate');
    assert.equal(canonicalN02CapabilityForExternalSource(sourceId), undefined);
  }
});
