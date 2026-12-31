import assert from 'node:assert/strict';
import test from 'node:test';
import { examineN06StructuralReceipts } from './N06LearningStructuralGate';
const pin='9332801b938b80df4cc4a4646b57d8b679d88ea0';
const wheel='8a79f269b6adef1113e9fe1673872d33014648c27099c631c4df94e11acd9f95';
const corr='local-fixture-only';
function fixture(){
 const common={commit_pin_state:'UNVERIFIED',artifact_pin_state:'MATCH',artifact_sha256:wheel as string|null,dependency_pin_valid:true,package_record_valid:true,model_hash_sha256:'a'.repeat(64),matrix:{valid:true,model_hash_sha256:'b'.repeat(64),position_count:27,semantic_execution:false}};
 return {desc:{...structuredClone(common),expected_commit:pin,installed_commit:null as string|null,available:true,model_valid:true},envelope:{operation:'sara.ccro.validate',correlation_id:corr,result:{...structuredClone(common),valid:true,status:'PASS',state_mutated:false,trace_integrity:true,provenance_integrity:true,validation_scope:'STRUCTURAL_CCRO_CONTRACT_ONLY; NOT_GLOBAL_SEMANTIC_VALIDATION'}}};
}
test('pinned artifact structural PASS is explicitly not action authorization; exact VCS alternative',()=>{
 const {desc,envelope}=fixture();let got=examineN06StructuralReceipts(desc,envelope,corr);assert.equal(got.state,'PASS');assert.equal(got.pinMode,'ARTIFACT');assert.equal(got.actionAuthorized,false);
 desc.installed_commit=pin;desc.commit_pin_state=envelope.result.commit_pin_state='MATCH';desc.artifact_pin_state=envelope.result.artifact_pin_state='UNVERIFIED';desc.artifact_sha256=envelope.result.artifact_sha256=null;
 got=examineN06StructuralReceipts(desc,envelope,corr);assert.equal(got.state,'PASS');assert.equal(got.pinMode,'VCS');assert.equal(got.actionAuthorized,false);
});
test('forged correlation, pin, integrity, state mutation, matrix or model mismatch never passes',()=>{
 const changes=[(f:ReturnType<typeof fixture>)=>{f.envelope.correlation_id='wrong'},(f:ReturnType<typeof fixture>)=>{f.desc.expected_commit='wrong'},(f:ReturnType<typeof fixture>)=>{f.envelope.result.package_record_valid=false},(f:ReturnType<typeof fixture>)=>{f.envelope.result.trace_integrity=false},(f:ReturnType<typeof fixture>)=>{f.envelope.result.provenance_integrity=false},(f:ReturnType<typeof fixture>)=>{f.envelope.result.state_mutated=true},(f:ReturnType<typeof fixture>)=>{f.envelope.result.matrix.position_count=26},(f:ReturnType<typeof fixture>)=>{f.envelope.result.matrix.model_hash_sha256='c'.repeat(64)},(f:ReturnType<typeof fixture>)=>{f.envelope.result.model_hash_sha256='c'.repeat(64)},(f:ReturnType<typeof fixture>)=>{f.desc.installed_commit='different'},(f:ReturnType<typeof fixture>)=>{f.desc.artifact_sha256=f.envelope.result.artifact_sha256='c'.repeat(64)}];
 for(const change of changes){const f=fixture();change(f);const result=examineN06StructuralReceipts(f.desc,f.envelope,corr);assert.equal(result.state,'BLOCKED');assert.equal(result.actionAuthorized,false);}
});

const pin66='1970edd66bace521fd2124730ea642ad53af5b5b';
const wheel66='e7b879dfe0039ea1f5fa03a758440a88563a7d240be81e4d05297eac7e2cf030';
test('reviewed #66 exact archive and VCS are structural only',()=>{
 const f=fixture(); f.desc.expected_commit=pin66; f.desc.artifact_sha256=f.envelope.result.artifact_sha256=wheel66;
 let got=examineN06StructuralReceipts(f.desc,f.envelope,corr);assert.equal(got.state,'PASS');assert.equal(got.pinMode,'ARTIFACT');assert.equal(got.actionAuthorized,false);
 f.desc.installed_commit=pin66;f.desc.commit_pin_state=f.envelope.result.commit_pin_state='MATCH';f.desc.artifact_pin_state=f.envelope.result.artifact_pin_state='UNVERIFIED';f.desc.artifact_sha256=f.envelope.result.artifact_sha256=null;
 got=examineN06StructuralReceipts(f.desc,f.envelope,corr);assert.equal(got.state,'PASS');assert.equal(got.pinMode,'VCS');assert.equal(got.actionAuthorized,false);
});
test('cross-release archive or VCS and unreviewed release never confer structural PASS',()=>{
 for(const [expected,artifact] of [[pin66,wheel],[pin,wheel66],['0'.repeat(40),wheel66]]){
  const f=fixture();f.desc.expected_commit=expected;f.desc.artifact_sha256=f.envelope.result.artifact_sha256=artifact;
  const got=examineN06StructuralReceipts(f.desc,f.envelope,corr);assert.equal(got.state,'BLOCKED');assert.equal(got.actionAuthorized,false);
 }
 const f=fixture();f.desc.expected_commit=pin66;f.desc.installed_commit=pin;f.desc.commit_pin_state=f.envelope.result.commit_pin_state='MATCH';f.desc.artifact_pin_state=f.envelope.result.artifact_pin_state='UNVERIFIED';f.desc.artifact_sha256=f.envelope.result.artifact_sha256=null;
 assert.equal(examineN06StructuralReceipts(f.desc,f.envelope,corr).state,'BLOCKED');
});
const pin68='cb07e57e14d0b6d9bfda76025a8c4284bfb3fe57';
const wheel68='44577fe5c00e9e5e43f31760ee21cd534a3cf37ce0f64f9ef1cc4e4f52188283';
test('reviewed #68 exact pair passes structurally but crossed archive/VCS does not',()=>{
 const f=fixture();f.desc.expected_commit=pin68;f.desc.artifact_sha256=f.envelope.result.artifact_sha256=wheel68;
 let got=examineN06StructuralReceipts(f.desc,f.envelope,corr);assert.equal(got.state,'PASS');assert.equal(got.pinCommit,pin68);assert.equal(got.actionAuthorized,false);
 f.desc.artifact_sha256=f.envelope.result.artifact_sha256=wheel66;assert.equal(examineN06StructuralReceipts(f.desc,f.envelope,corr).state,'BLOCKED');
 f.desc.expected_commit=pin66;f.desc.artifact_sha256=f.envelope.result.artifact_sha256=wheel68;assert.equal(examineN06StructuralReceipts(f.desc,f.envelope,corr).state,'BLOCKED');
 f.desc.expected_commit=pin68;f.desc.installed_commit=pin68;f.desc.commit_pin_state=f.envelope.result.commit_pin_state='MATCH';f.desc.artifact_pin_state=f.envelope.result.artifact_pin_state='UNVERIFIED';f.desc.artifact_sha256=f.envelope.result.artifact_sha256=null;
 got=examineN06StructuralReceipts(f.desc,f.envelope,corr);assert.equal(got.state,'PASS');assert.equal(got.pinMode,'VCS');assert.equal(got.actionAuthorized,false);
 f.desc.installed_commit=pin66;assert.equal(examineN06StructuralReceipts(f.desc,f.envelope,corr).state,'BLOCKED');
});
