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


/**
 * External N02 delegation is authorized only when the source is explicitly
 * adapter-bound and the requested N02 capability matches its canonical map.
 * A catalog candidate or a caller-supplied capability string is not authority.
 */
export function authorizeN06ExternalCapability(sourceId: string, capability: string): boolean {
  const canonical = canonicalN02CapabilityForExternalSource(sourceId);
  return Boolean(canonical && canonical === capability.trim());
}
