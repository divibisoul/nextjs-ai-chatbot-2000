# N06 — CC–RO Generative Governance

**Owner:** N06 cognitive synthesis/support, planning, session context, capability authorization and bounded agent/tool execution.  
**State:** proposed per-nucleus optimization contract; provider and peer execution remain separate evidence gates.

## Foundations
- Identity/provenance of cognitive task, context, plan, agent, tool, capability, policy and result.
- Separation of model-generated plan, policy authorization, tool invocation and observed effect.
- Least privilege, bounded agency, human review and reversible execution.
- Session/user scope, context freshness, privacy and continuity.
- Canonical Mesh identity, correlation, idempotency and source evidence.

## Principles
- N06 owns support/cognition/planning and its native execution policy; N05 owns inference/conversation/retrieval; N04 owns tools/documents; N02 owns specialized reasoning; N07 orchestrates.
- Model output cannot authorize itself, activate external capabilities or widen policy scope.
- External capabilities require both a registered source adapter and an active, owner-approved capability binding.
- A plan is not an execution; a tool result is not proof of a desired effect.
- Agent steps, time, resource and delegation are bounded and observable.

## Operational rules
1. Inspect canonical N06 capability list, dispatcher, execution policy, native handlers, peer adapter, agent registry and tests before changes.
2. Resolve capability identity/version and owner before any dispatch; reject unknown or mismatched names.
3. Evaluate authorization and activation before calling any external adapter; fail closed on missing source, inactive capability or missing policy.
4. Keep allowlists, step ceiling, tool permissions, timeout, cancellation and human review in deterministic policy code, not model prompt text.
5. Preserve source/context scope and provenance through planning, tool invocation and result.
6. Distinguish support.context, support.artifacts, support.documents, support.tool-execution, support.streaming, support.mesh and support.ai-pilot states.
7. External MetaGPT, OpenHands, smolagents, DSPy or other augmenters remain separate adapters with pinned versions, source provenance, permission and direct behavior tests.
8. On any unrecognized plan/dispatch or policy conflict, pause that dispatch only; open separate investigations for schema, owner, source activation, policy, runtime and tool side effects.
9. Pair preventive controls with generative capability improvements; audit the policy itself for false positives, bypasses and overblocking.
10. Preserve trace/correlation and exact execution receipt; no mock adapter or static capability declaration can prove a live external action.
11. Revisit plans and context after observed outcomes while preserving the original request and policy decision.

## Functional affinity
- N05: inference provides model outputs; N06 transforms authorized inputs into plans and bounded support actions.
- N04: N06 may request tools/documents; N04 validates and executes its own tools.
- N02: specialized reasoning may enrich a plan; N02 does not grant tool permission.
- N03: audio/transcripts may become support context under consent and source policy.
- N01: device/session identity and registry; N01 does not replace N06's execution policy.
- N07: route, resource admission, federation and SuperGPU; N07 cannot bypass N06 policy.
- SARA/CCRO: findings, recursive audit and cycle governance; no duplicate cognitive ledger.

## Required input/output contract
Input: task/correlation, principal/session, context refs, proposed plan, capability ID/version, owner, source adapter, authorization/activation decision, step/resource/time budget and consent if required.

Output: allow/deny/review decision, policy version, bounded execution trace, each tool/agent step, input/output hashes, partial failures, cancellation, evidence refs, observed effects and epistemic state.

## Known work and unresolved gates
- PR #49 blocks external N02 dispatch until authorization and activation; CI on its exact head was not observed in the forensic snapshot.
- PR #39 adds MetaGPT runtime adapter; PR #37 adds provider agents; each needs source pin, activation gate, permission and direct behavior evidence.
- PR #43 re-enables E2E coverage; verify tests actually execute in current workflow.
- N06 canonical capability vocabulary previously diverged from legacy Nucleus05Processor names; preserve compatibility exports but verify all native handlers map to support.*.
- N06 HMAC golden vectors and N07 Go interoperability remain a separate transport gate.
- N06/SARA federated context and continuity do not prove durable memory; distinguish process-local, file-backed and restart-verified states.

## Optimization acceptance
Every dispatch must prove owner resolution, active source adapter, authorization-before-execution, step/time/resource bounds, direct handler test, negative unknown/inactive tests, trace/provenance and exact-head CI. Live provider/peer behavior is required for integrated or online status.
