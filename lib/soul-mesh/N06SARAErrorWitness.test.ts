import assert from 'node:assert/strict';
import test from 'node:test';
import { sendFromN06 } from './N06PeerAdapter';
import { signSoulMeshResponse } from './SoulMeshHmac';

test('only exact signed N01/SARA auth denial is sanitized, and generic 502 remains unknown',async()=>{
 const original=globalThis.fetch,old={...process.env},secret='local-sara-envelope-test-xxxxxxxxxxxxxxxx';
 process.env.SOUL_MESH_N01_URL='http://127.0.0.1:29991';process.env.SOUL_MESH_HMAC_SECRET=secret;delete process.env.SOUL_MESH_SECRET;
 let calls=0,mode='denied';
 globalThis.fetch=async(_url,init)=>{
  calls++;const message=JSON.parse(String(init?.body));
  const request=mode==='wrong-capability'?{...message,capability:'sara.ccro.validate@1.0.0'}:message;
  const code=mode==='generic'?'SARA_SERVICE_UNAVAILABLE':'SARA_HTTP_401:private-upstream-detail';
  const signed=signSoulMeshResponse(request,{provider:mode==='wrong-provider'?'other':'SARA',code},'error',secret);
  return new Response(JSON.stringify({...signed.message,nonce:signed.nonce,hmac:mode==='forged'?'0'.repeat(64):signed.hmac}),{status:502});
 };
 try{
  for(const [state,expected] of [['denied','SARA_HTTP_401'],['generic','N06_MESH_HTTP_502'],['wrong-provider','N06_MESH_HTTP_502'],['wrong-capability','N06_MESH_HTTP_502'],['forged','N06_MESH_RESPONSE_HMAC_INVALID']]){
   mode=state;const prior=calls;await assert.rejects(sendFromN06('N01','sara.capabilities@1.0.0',{},1000,'test-'+state,'test-'+state,0),(err:Error)=>err.message===expected&&!err.message.includes('private'));assert.equal(calls,prior+1);
  }
 }finally{globalThis.fetch=original;for(const k of ['SOUL_MESH_N01_URL','SOUL_MESH_HMAC_SECRET','SOUL_MESH_SECRET']){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}}
});
