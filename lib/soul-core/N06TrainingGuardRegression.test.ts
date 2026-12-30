import assert from 'node:assert/strict';
import test from 'node:test';
import { executeN06LearningAffinity,validateLearningVectors } from './N06LearningAffinityRuntime';
import { createSoulMeshMessage } from '../soul-mesh/SoulMeshProtocol';

test('training vectors must be finite, dense and paired before external work',()=>{
 assert.throws(()=>validateLearningVectors([NaN],[0]),/FINITE_VECTORS_REQUIRED/);
 assert.throws(()=>validateLearningVectors(Array(1),[0]),/FINITE_VECTORS_REQUIRED/);
});

test('legacy direct compatibility without authenticated action authorization never dispatches neural.learn',async()=>{
 const old={...process.env},original=globalThis.fetch,calls:string[]=[];
 process.env.SOUL_MESH_N07_URL='http://127.0.0.1:29997';process.env.SARA_BASE_URL='http://127.0.0.1:29998';process.env.SARA_API_TOKEN='fixture';process.env.SOUL_SARA_MESH_MODE='direct';(process.env as Record<string,string|undefined>).NODE_ENV='test';delete process.env.SOUL_MESH_HMAC_SECRET;delete process.env.SOUL_MESH_SECRET;
 globalThis.fetch=async (url,init)=>{
  if(String(url).includes('29998')){calls.push('sara.capabilities');return new Response(JSON.stringify({owner:'SARA'}),{status:200});}
  const m=JSON.parse(String(init?.body));calls.push(m.capability);
  return new Response(JSON.stringify(createSoulMeshMessage({source:'N07',target:'N06',kind:'response',capability:m.capability,correlationId:m.correlationId,payload:{status:'ok',metadata:{parameters:JSON.stringify({size:2})}},transport:'HTTP'})),{status:200});
 };
 try{const r=await executeN06LearningAffinity({input:[0,1],target:[1,0],correlationId:'synthetic-missing-permit'});assert.equal(calls.includes('neural.learn'),false,`training dispatched before owner authorization: ${calls}`);assert.equal(r.learningExecuted,false);assert.ok(!r.primitivesObserved.includes('neural.learn'));}
 finally{globalThis.fetch=original;for(const key of ['SOUL_MESH_N07_URL','SARA_BASE_URL','SARA_API_TOKEN','SOUL_SARA_MESH_MODE','NODE_ENV','SOUL_MESH_HMAC_SECRET','SOUL_MESH_SECRET']){if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];}}
});
