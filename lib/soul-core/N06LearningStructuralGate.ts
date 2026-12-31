import { saraDescribeCCRO,saraValidateCCRO } from '../sara/SARAClient';
import { selectSaraMesh,saraMeshReady } from '../sara/SaraMeshRouting';

// Closed, reviewed pairs: the archive is evidence of the same reviewed release,
 // never evidence of a VCS installation. #63 remains a historical compatible pin.
const REVIEWED_RELEASES=[
 {commit:'9332801b938b80df4cc4a4646b57d8b679d88ea0',wheel:'8a79f269b6adef1113e9fe1673872d33014648c27099c631c4df94e11acd9f95'},
 {commit:'1970edd66bace521fd2124730ea642ad53af5b5b',wheel:'e7b879dfe0039ea1f5fa03a758440a88563a7d240be81e4d05297eac7e2cf030'},
 {commit:'cb07e57e14d0b6d9bfda76025a8c4284bfb3fe57',wheel:'44577fe5c00e9e5e43f31760ee21cd534a3cf37ce0f64f9ef1cc4e4f52188283'},
] as const;
const STRUCTURAL_SCOPE='STRUCTURAL_CCRO_CONTRACT_ONLY; NOT_GLOBAL_SEMANTIC_VALIDATION';
const record=(v:unknown):Record<string,unknown>|undefined=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:undefined;
const sha=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export type N06LearningStructuralGate={state:'NOT_REQUESTED'|'PASS'|'BLOCKED';scope:'STRUCTURAL_PREREQUISITE_ONLY_NOT_ACTION_AUTHORIZATION';owner:'SARA';actionAuthorized:false;reason?:string;modelSHA256?:string;matrixSHA256?:string;pinMode?:'VCS'|'ARTIFACT';pinCommit?:string};
const base=():N06LearningStructuralGate=>({state:'NOT_REQUESTED',scope:'STRUCTURAL_PREREQUISITE_ONLY_NOT_ACTION_AUTHORIZATION',owner:'SARA',actionAuthorized:false});
export const noStructuralGate=base;
const blocked=(reason:string):N06LearningStructuralGate=>({...base(),state:'BLOCKED',reason});

/** Check only owner-supplied evidence. This parser cannot authorize an action,
 * even when every structural validation field is true. Pin changes re-open
 * review rather than silently reclassify an archive as a VCS installation. */
export function examineN06StructuralReceipts(description:unknown,validation:unknown,correlationId:string):N06LearningStructuralGate {
 const desc=record(description),envelope=record(validation),gate=record(envelope?.result),matrix=record(gate?.matrix),describedMatrix=record(desc?.matrix);
 const release=REVIEWED_RELEASES.find(candidate=>candidate.commit===desc?.expected_commit);
 if(!release||!desc||!envelope||!gate||!matrix||!describedMatrix||envelope.operation!=='sara.ccro.validate'||envelope.correlation_id!==correlationId||
    desc.available!==true||desc.model_valid!==true||gate.valid!==true||gate.status!=='PASS'||gate.state_mutated!==false||gate.validation_scope!==STRUCTURAL_SCOPE||
    gate.trace_integrity!==true||gate.provenance_integrity!==true||desc.dependency_pin_valid!==true||desc.package_record_valid!==true||gate.dependency_pin_valid!==true||gate.package_record_valid!==true||
    gate.commit_pin_state!==desc.commit_pin_state||gate.artifact_pin_state!==desc.artifact_pin_state||gate.artifact_sha256!==desc.artifact_sha256||
    !sha(gate.model_hash_sha256)||desc.model_hash_sha256!==gate.model_hash_sha256||!sha(matrix.model_hash_sha256)||describedMatrix.model_hash_sha256!==matrix.model_hash_sha256||
    matrix.valid!==true||describedMatrix.valid!==true||matrix.position_count!==27||describedMatrix.position_count!==27||matrix.semantic_execution!==false||describedMatrix.semantic_execution!==false)return blocked('SARA_CCRO_STRUCTURAL_GATE_UNCONFIRMED');
 const pinMode=desc.commit_pin_state==='MATCH'&&desc.installed_commit===release.commit&&desc.artifact_pin_state==='UNVERIFIED'&&desc.artifact_sha256===null?'VCS':
  desc.commit_pin_state==='UNVERIFIED'&&desc.installed_commit===null&&desc.artifact_pin_state==='MATCH'&&desc.artifact_sha256===release.wheel?'ARTIFACT':undefined;
 if(!pinMode)return blocked('SARA_CCRO_STRUCTURAL_GATE_UNCONFIRMED');
 return {...base(),state:'PASS',modelSHA256:gate.model_hash_sha256,matrixSHA256:matrix.model_hash_sha256,pinMode,pinCommit:release.commit};
}

export async function observeN06StructuralGate(correlationId:string):Promise<N06LearningStructuralGate>{
 try{
  // For the training prerequisite, no legacy direct HTTP or shadow result is
  // accepted. The existing SARA Mesh relay verifies N01 HMAC and owner correlation.
  if(!saraMeshReady()||!selectSaraMesh('sara.ccro.describe@1.0.0')||!selectSaraMesh('sara.ccro.validate@1.0.0'))return blocked('SARA_CCRO_STRUCTURAL_GATE_REQUIRED');
  const description=await saraDescribeCCRO(correlationId);
  const validation=await saraValidateCCRO(correlationId);
  return examineN06StructuralReceipts(description,validation,correlationId);
 }catch(error){const code=error instanceof Error?error.message:'';return blocked(/^SARA_HTTP_(401|403)$/.test(code)?code:'SARA_CCRO_STRUCTURAL_GATE_UNCONFIRMED');}
}
