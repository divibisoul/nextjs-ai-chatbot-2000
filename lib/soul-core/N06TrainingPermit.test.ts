import test from 'node:test';import assert from 'node:assert/strict';import {createHash,createHmac} from 'node:crypto';
import {buildTrainingAction,trainingActionSHA,verifyTrainingPermit} from './N06TrainingPermit';
const key='fixture-key-distinct-xxxxxxxxxxxxxxxx';
const gate:any={state:'PASS',modelSHA256:'a'.repeat(64),matrixSHA256:'b'.repeat(64),pinCommit:'1970edd66bace521fd2124730ea642ad53af5b5b',actionAuthorized:false};
test('training permit binds exact binary ordered vectors and action',()=>{
 const a=buildTrainingAction([0,1],[2,3],'fixture-corr','isolated-authorization-test',gate);
 const b=Buffer.alloc(36);b.writeUInt32BE(2);[0,1,2,3].forEach((x,i)=>b.writeDoubleBE(x,4+8*i));assert.equal(a.vector_sha256,createHash('sha256').update('soul.training.vector/1\0').update(b).digest('hex'));
 assert.notEqual(a.vector_sha256,buildTrainingAction([2,3],[0,1],'fixture-corr','isolated-authorization-test',gate).vector_sha256);
 assert.throws(()=>buildTrainingAction([0],[1],'fixture-corr','fixture',{...gate,pinCommit:'9332801b938b80df4cc4a4646b57d8b679d88ea0'}));
});
test('only exact authenticated nonexpired permit is usable',()=>{
 const a=buildTrainingAction([0],[1],'fixture-corr','isolated-authorization-test',gate);const sha=trainingActionSHA(a);const now=Date.now();
 const p={schema:'soul.training.permit/1',status:'AUTHORIZED_LOCAL_FIXTURE_POLICY',action:a,action_sha256:sha,token:'c'.repeat(64),expires_at_ms:now+5000,sara_review_sha256:'d'.repeat(64),n07_decision_id:sha,max_effects:1,proof:''};
 p.proof=createHmac('sha256',key).update(['permit',sha,p.token,String(p.expires_at_ms),p.sara_review_sha256].join('\n')).digest('hex');
 assert.ok(verifyTrainingPermit(p,a,key,now));assert.equal(verifyTrainingPermit(p,a,key,now+6000),undefined);
 assert.equal(verifyTrainingPermit({...p,proof:'0'.repeat(64)},a,key,now),undefined);
 assert.equal(verifyTrainingPermit({...p,action:{...a,purpose:'other'}},a,key,now),undefined);
});
