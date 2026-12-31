import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import { sendFromN06 } from '../soul-mesh/N06PeerAdapter';
import type { N06LearningStructuralGate } from './N06LearningStructuralGate';
// Both releases are explicit, independent fixture configurations; never a fallback.
const HISTORICAL_PIN='1970edd66bace521fd2124730ea642ad53af5b5b';
const CURRENT_PIN='cb07e57e14d0b6d9bfda76025a8c4284bfb3fe57';
const knownPin=(pin:unknown):pin is string=>pin===HISTORICAL_PIN||pin===CURRENT_PIN;
const ref=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_.:@-]{1,128}$/.test(x);
const hex=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const fields=['schema','origin','target','operation','correlation_id','purpose','vector_sha256','dimension','model_sha256','matrix_sha256','ccro_pin'] as const;
export type TrainingAction={schema:'soul.training.action/1';origin:'N06';target:'N07';operation:'neural.learn@1.0.0';correlation_id:string;purpose:string;vector_sha256:string;dimension:number;model_sha256:string;matrix_sha256:string;ccro_pin:string};
type Permit={schema:'soul.training.permit/1';status:'AUTHORIZED_LOCAL_FIXTURE_POLICY';action:TrainingAction;action_sha256:string;token:string;expires_at_ms:number;sara_review_sha256:string;n07_decision_id:string;proof:string;max_effects:1};
const record=(v:unknown):Record<string,unknown>|undefined=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:undefined;
const mac=(key:string,...parts:string[])=>createHmac('sha256',key).update(parts.join('\n'),'utf8').digest('hex');
const same=(a:string,b:string)=>hex(a)&&hex(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
export function buildTrainingAction(input:number[],target:number[],corr:string,purpose:string,gate:N06LearningStructuralGate,pin=process.env.SOUL_TRAINING_CCRO_PIN):TrainingAction{
 if(!knownPin(pin)||gate.state!=='PASS'||gate.pinCommit!==pin||!hex(gate.modelSHA256)||!hex(gate.matrixSHA256)||!ref(corr)||!ref(purpose)||input.length!==target.length||input.length<1||input.length>4096)throw new Error('N06_ACTION_POLICY_BINDING');
 const b=Buffer.alloc(4+16*input.length);b.writeUInt32BE(input.length);const values=[...input,...target];
 values.forEach((v,i)=>{if(!Number.isFinite(v))throw new Error('N06_ACTION_VECTOR_FINITE');b.writeDoubleBE(v===0?0:v,4+8*i)});
 return {schema:'soul.training.action/1',origin:'N06',target:'N07',operation:'neural.learn@1.0.0',correlation_id:corr,purpose,vector_sha256:createHash('sha256').update('soul.training.vector/1\0').update(b).digest('hex'),dimension:input.length,model_sha256:gate.modelSHA256,matrix_sha256:gate.matrixSHA256,ccro_pin:pin};
}
export const trainingActionSHA=(action:TrainingAction)=>createHash('sha256').update(fields.map(k=>String(action[k])).join('\n'),'utf8').digest('hex');
export function verifyTrainingPermit(value:unknown,a:TrainingAction,key:string,now=Date.now()):Permit|undefined{
 const p=record(value),x=record(p?.action);const sha=trainingActionSHA(a);
 if(!p||!x||Object.keys(p).length!==10||Object.keys(x).length!==fields.length||fields.some(k=>x[k]!==a[k])||p.schema!=='soul.training.permit/1'||p.status!=='AUTHORIZED_LOCAL_FIXTURE_POLICY'||p.action_sha256!==sha||p.n07_decision_id!==sha||p.max_effects!==1||!hex(p.token)||!hex(p.sara_review_sha256)||!hex(p.proof)||typeof p.expires_at_ms!=='number'||!Number.isSafeInteger(p.expires_at_ms)||p.expires_at_ms<=now||p.expires_at_ms>now+15000||Buffer.byteLength(key)<32||!same(p.proof,mac(key,'permit',sha,p.token,String(p.expires_at_ms),p.sara_review_sha256)))return undefined;
 return p as Permit;
}
export type AuthorizedLearningResult={state:'NOT_ENABLED'|'PERMIT_UNCONFIRMED'|'APPLIED'|'EFFECT_UNCONFIRMED';summary?:{action_sha256:string;sara_review_sha256:string;n07_decision_id:string;learning_state?:'APPLIED'}};
export async function authorizeAndLearn(input:number[],target:number[],corr:string,gate:N06LearningStructuralGate):Promise<AuthorizedLearningResult>{
 const key=(process.env.SOUL_CIRCULATION_N06_N07_KEY??'').trim(),mesh=(process.env.SOUL_MESH_HMAC_SECRET??'').trim(),purpose=process.env.SOUL_N06_TRAINING_PURPOSE??'';
 if(process.env.SOUL_TRAINING_PERMIT_FIXTURE_ONLY!=='true'||Buffer.byteLength(key)<32||Buffer.byteLength(mesh)<32||key===mesh||key===process.env.SOUL_MESH_TOKEN||!ref(purpose))return {state:'NOT_ENABLED'};
 let permit:Permit|undefined;let action:TrainingAction;
 try{
  action=buildTrainingAction(input,target,corr,purpose,gate);const sha=trainingActionSHA(action);
  // Never dispatch a vector before verified owner permit. No issue retry.
  const rsp=record(await sendFromN06('N07','neural.training.permit@1.0.0',{action,proof:mac(key,'issue',sha)},10000,corr,corr,0));
  const raw=record(rsp?.metadata)?.training_permit;if(rsp?.status!=='ok'||typeof raw!=='string'||raw.length>8192)return {state:'PERMIT_UNCONFIRMED'};
  permit=verifyTrainingPermit(JSON.parse(raw),action,key);if(!permit)return {state:'PERMIT_UNCONFIRMED'};
 }catch{return {state:'PERMIT_UNCONFIRMED'}}
 const summary={action_sha256:permit.action_sha256,sara_review_sha256:permit.sara_review_sha256,n07_decision_id:permit.n07_decision_id};
 // Recheck after await, then exactly one dispatch. No token/MAC in result or trace.
 if(permit.expires_at_ms<=Date.now())return {state:'PERMIT_UNCONFIRMED'};
 try{
  const r=record(await sendFromN06('N07','neural.learn@1.0.0',{values:[...input,...target],training_permit_token:permit.token,training_permit_proof:mac(key,'consume',permit.action_sha256,permit.token),training_purpose:action.purpose},10000,corr,corr,0));
  if(r?.status==='ok'&&record(r.metadata)?.learning_state==='APPLIED')return {state:'APPLIED',summary:{...summary,learning_state:'APPLIED'}};
 }catch{}
 return {state:'EFFECT_UNCONFIRMED',summary};
}
