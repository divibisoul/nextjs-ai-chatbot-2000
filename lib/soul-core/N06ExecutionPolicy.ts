import { NUCLEUS_06_CAPABILITIES, supportsNucleus06Capability } from './Nucleus06Capabilities';
import { NUCLEUS_06_TOOL_IDS } from './N06ToolIds';
import { canonicalN02CapabilityForExternalSource } from './N06ExternalCapabilitySources';

export interface N06ExecutionPolicy { maxSteps: number; allowedCapabilities: readonly string[]; }

export const DEFAULT_N06_EXECUTION_POLICY: N06ExecutionPolicy = {
  maxSteps: 5,
  allowedCapabilities: [...NUCLEUS_06_CAPABILITIES, ...NUCLEUS_06_TOOL_IDS.map((id) => `tool:${id}`)],
};

export function authorizeN06Capability(capability: string, policy = DEFAULT_N06_EXECUTION_POLICY): boolean {
  if (capability.startsWith('tool:')) return policy.allowedCapabilities.includes(capability);
  return supportsNucleus06Capability(capability) && policy.allowedCapabilities.includes(capability);
}

export function enforceN06Step(step: number, policy = DEFAULT_N06_EXECUTION_POLICY): void {
  if (!Number.isInteger(step) || step < 1 || step > policy.maxSteps) throw new Error(`N06_STEP_LIMIT:${policy.maxSteps}`);
}

const CONTEXTUAL_CAPABILITIES = new Set([
  ...NUCLEUS_06_TOOL_IDS.map((id) => `tool:${id}`),
  'support.tool-execution',
  'support.artifacts',
  'support.documents',
]);

export function requiresN06MeshUserContext(capability: string): boolean {
  return CONTEXTUAL_CAPABILITIES.has(capability);
}

/**
 * Resolve the only permitted external N02 dispatch shape before entering
 * the dispatcher. Discovery candidates and caller-supplied capability names
 * never grant authority.
 */
export function resolveN06ExternalCapabilityRequest(payload: unknown): { sourceId: string; capability: string } {
  const value = payload && typeof payload === 'object' && !Array.isArray(payload)
    ? payload as Record<string, unknown>
    : {};
  const sourceId = typeof value.sourceId === 'string' ? value.sourceId.trim() : '';
  const requestedCapability = typeof value.capability === 'string' ? value.capability.trim() : '';

  if (!sourceId) throw new Error('N06_EXTERNAL_SOURCE_REQUIRED');
  const canonical = canonicalN02CapabilityForExternalSource(sourceId);
  if (!canonical) throw new Error(`N06_EXTERNAL_SOURCE_NOT_ACTIVATED:${sourceId}`);
  if (canonical !== requestedCapability) throw new Error(`N06_EXTERNAL_CAPABILITY_SOURCE_MISMATCH:${sourceId}`);

  return { sourceId, capability: canonical };
}

/**
 * Boolean compatibility helper retained for existing callers.
 * A catalog candidate or a caller-supplied capability string is not authority.
 */
export function authorizeN06ExternalCapability(sourceId: string, capability: string): boolean {
  const canonical = canonicalN02CapabilityForExternalSource(sourceId);
  return Boolean(canonical && canonical === capability.trim());
}
