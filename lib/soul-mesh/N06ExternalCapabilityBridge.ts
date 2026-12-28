import { n06PeerMeshBridge } from './N06PeerMeshBridge';
import { canonicalN02CapabilityForExternalSource } from '@/lib/soul-core/N06ExternalCapabilitySources';

export type N06ExternalCapabilityRequest = {
  sourceId: string;
  capability: string;
  payload?: unknown;
  correlationId: string;
  traceId?: string;
  workloads?: unknown[];
  candidate?: Record<string, unknown>;
  strategy?: string;
};

export async function delegateN06ExternalCapability(
  request: N06ExternalCapabilityRequest,
): Promise<unknown> {
  const sourceId = request.sourceId.trim();
  if (!sourceId) throw new Error('N06_EXTERNAL_SOURCE_REQUIRED');
  const capability = request.capability.trim();
  if (!capability) throw new Error('N06_EXTERNAL_CAPABILITY_REQUIRED');
  const correlationId = request.correlationId.trim();
  if (!correlationId) throw new Error('N06_EXTERNAL_CORRELATION_REQUIRED');
  const canonical = canonicalN02CapabilityForExternalSource(sourceId);
  if (!canonical) throw new Error(`N06_EXTERNAL_SOURCE_NOT_ACTIVATED:${sourceId}`);
  if (canonical !== capability) throw new Error(`N06_EXTERNAL_CAPABILITY_SOURCE_MISMATCH:${sourceId}`);

  const result = await n06PeerMeshBridge.request(
    'N02',
    capability,
    {
      payload: request.payload ?? {},
      metadata: {
        source_id: sourceId,
        prefrontal_orbital: 'true',
        workloads_json: JSON.stringify(request.workloads ?? []),
        candidate_json: JSON.stringify(request.candidate ?? { capability }),
        strategy: request.strategy ?? 'n06-external-tool-preflight',
      },
    },
    correlationId,
    request.traceId?.trim() || correlationId,
  );
  return result.payload;
}
