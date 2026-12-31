// Test-only Node 24 resolver. Keep normal application resolution unchanged.
// Fallback only for local TS sibling imports and five audited cross-directory
// dependencies of the existing training guard/permit tests. No alias, bare
// package, absolute path or arbitrary parent traversal fallback.
import { registerHooks } from 'node:module';

const roots = ['../lib/soul-mesh/', '../lib/soul-core/', '../lib/sara/']
  .map(path => new URL(path, import.meta.url).href);
const cross = new Set([
  ['../lib/soul-mesh/SoulMeshHmac.test.ts', '../soul-neural/N07NeuralBridge'],
  ['../lib/soul-core/N06LearningStructuralGate.ts', '../sara/SARAClient'],
  ['../lib/soul-core/N06LearningStructuralGate.ts', '../sara/SaraMeshRouting'],
  ['../lib/soul-core/N06TrainingPermit.ts', '../soul-mesh/N06PeerAdapter'],
  ['../lib/sara/SARAClient.ts', '../soul-mesh/N06PeerAdapter'],
].map(([parent, specifier]) => new URL(parent, import.meta.url).href + '\n' + specifier));

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      const parent = context.parentURL;
      const allowed = parent && (
        (roots.some(root => parent.startsWith(root)) && /^\.\/[A-Za-z0-9_-]+$/.test(specifier)) ||
        cross.has(parent + '\n' + specifier)
      );
      if (error?.code !== 'ERR_MODULE_NOT_FOUND' || !allowed) throw error;
      return nextResolve(specifier + '.ts', context);
    }
  },
});
