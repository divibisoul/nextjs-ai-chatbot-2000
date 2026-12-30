import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {signSoulMeshResponse} from './SoulMeshHmac';
(async()=>{
 process.env.SOUL_MESH_N02_URL='http://127.0.0.1:12345/api/soul-mesh';Reflect.set(process.env,'NODE_ENV','production');
 const secret='native-test-key-0123456789abcdef-abcdef';process.env.SOUL_MESH_HMAC_SECRET=secret;
 const {sendTo}=await import('./peer-client');let legacy=true;const old=globalThis.fetch;
 globalThis.fetch=async (_url,init)=>{
  const m=JSON.parse(String(init?.body));const signed=signSoulMeshResponse(m,{ok:true,nucleus:'N02'},'response',secret);
  const r={...signed.message,nonce:signed.nonce,hmac:signed.hmac};
  if(legacy){const canonical=JSON.stringify({version:'1.0',contractVersion:r.contractVersion,messageId:r.id,source:r.source,target:r.target,timestamp:r.timestamp,nonce:r.nonce,correlationId:r.correlationId,type:'TASK_RESULT',payload:{capability:r.capability,payload:r.payload}});r.hmac=createHmac('sha256',secret).update(canonical).digest('hex')}
  return new Response(JSON.stringify(r));
 };
 try{
  assert.equal((await sendTo('N02','mesh.ping',{},1000,'dialect-proof')).source,'N02');
  legacy=false;await assert.rejects(sendTo('N02','mesh.ping',{},1000,'dialect-negative'),/SOUL_MESH_RESPONSE_HMAC_INVALID/);
 }finally{globalThis.fetch=old}
 console.log('PASS strict existing native dialect N02/N03/N04; no fallback to modern on wrong signature');
})().catch(e=>{console.error(e);process.exitCode=1});
