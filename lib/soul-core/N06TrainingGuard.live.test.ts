import assert from 'node:assert/strict';
import test from 'node:test';
import { executeN06LearningAffinity } from './N06LearningAffinityRuntime';
const phase=process.env.SOUL_N06_TRAINING_GUARD_PHASE??'';
test('actual N06 composition with SARA structural prerequisite never dispatches unauthorized training',{skip:!phase},async()=>{
 const corr=`training-guard-${phase}-local-20261230`;
 const r=await executeN06LearningAffinity({input:[0,0,0,0,0,0,0,0],target:[1,1,1,1,1,1,1,1],correlationId:corr});
 assert.equal(r.correlationId,corr);assert.equal(r.learningExecuted,false);assert.equal(r.learningEffect,'NOT_ATTEMPTED');assert.equal(r.structuralGate.actionAuthorized,false);assert.equal(r.learningDurability,'NOT_ESTABLISHED');
 assert.ok(r.primitivesObserved.includes('neural.parameters'));assert.ok(!r.primitivesObserved.includes('neural.learn'));assert.equal(r.steps.find(s=>s.capability==='neural.learn')?.status,'skipped');
 if(phase==='structural-pass'){assert.equal(r.structuralGate.state,'PASS');assert.equal(r.structuralGate.pinMode,'ARTIFACT');assert.equal(r.learningAuthorization,'LACUNA_ACTION_BOUND_PERMIT_UNAVAILABLE');assert.ok(r.primitivesObserved.includes('sara.ccro.validate'));assert.equal(r.steps.find(s=>s.capability==='neural.learn')?.error,'N07_ACTION_BOUND_LEARNING_AUTHORIZATION_UNAVAILABLE');}
 else {assert.equal(r.structuralGate.state,'BLOCKED');assert.equal(r.learningAuthorization,'BLOCKED_STRUCTURAL_GATE');assert.equal(r.steps.find(s=>s.capability==='neural.learn')?.error,'SARA_CCRO_STRUCTURAL_GATE_REQUIRED');}
 if(r.ravanaReflection){assert.equal(r.ravanaReflection.effect,'NOT_ATTEMPTED');assert.ok(r.ravanaReflection.guardBlocks>=1);}
 if(phase==='denied'){assert.equal(r.structuralGate.reason,'SARA_HTTP_401');assert.equal(r.ravanaReflection?.projectedFailures,0);assert.ok(r.ravanaReflection!.guardBlocks>=2);}
 if(phase==='unavailable'){assert.equal(r.structuralGate.reason,'SARA_CCRO_STRUCTURAL_GATE_UNCONFIRMED');assert.equal(r.ravanaReflection?.projectedFailures,1);}
 const read=await executeN06LearningAffinity({correlationId:corr+'-read-only'});assert.equal(read.learningEffect,'NOT_REQUESTED');assert.equal(read.structuralGate.state,'NOT_REQUESTED');assert.ok(read.primitivesObserved.includes('neural.parameters'));assert.ok(!read.primitivesObserved.includes('neural.learn'));
 if(phase==='structural-pass')assert.ok(read.primitivesObserved.includes('sara.capabilities'));
 const sanitize=(v:typeof r)=>({correlationId:v.correlationId,primitivesObserved:v.primitivesObserved,steps:v.steps.map(s=>({nucleus:s.nucleus,capability:s.capability,status:s.status,error:s.error?.startsWith('SARA_')?'SARA_READ_OR_GUARD_BLOCKED':s.error})),learningExecuted:v.learningExecuted,learningEffect:v.learningEffect,structuralGate:v.structuralGate,learningAuthorization:v.learningAuthorization,learningDurability:v.learningDurability,ravanaReflection:v.ravanaReflection});
 console.log('N06_TRAINING_GUARD_ACTUAL '+JSON.stringify({phase,training:sanitize(r),readOnly:sanitize(read)}));
});
