import assert from 'node:assert/strict';
import test from 'node:test';
import { createSoulMeshMessage,type SoulMeshMessage } from '../soul-mesh/SoulMeshProtocol';
import { createSoulMeshNonce,signSoulMeshMessage,verifySoulMeshResponse } from '../soul-mesh/SoulMeshHmac';
const phase=process.env.SOUL_N06_RAVANA_LIVE_PHASE??'';
test('actual N06 signed read-only inspection, no vectors and bounded source-derived witness',{skip:!phase},async()=>{
 const endpoint=process.env.N06_TEST_URL??'';assert.equal(new URL(endpoint).hostname,'127.0.0.1');const secret=process.env.SOUL_MESH_HMAC_SECRET??'';assert.ok(secret.length>=32);
 const call=async(payload:unknown,auth=true,correlation=true)=>{
  const nonce=createSoulMeshNonce();const message=createSoulMeshMessage({source:'N05',target:'N06',kind:'request',capability:'learning.affinity.inspect@1.0.0',payload,transport:'HTTP',meta:{runtime:'local-proof',transport:'HTTP',encoding:'json',version:'1.1.0',nonce}});message.nonce=nonce;
  const headers={'content-type':'application/json','x-soul-mesh-nonce':nonce,'x-soul-mesh-hmac':auth?signSoulMeshMessage(message,secret,nonce):'invalid','x-soul-correlation-id':correlation?message.correlationId:'wrong-correlation'};
  const send=async()=>{const response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(message)});const body=await response.json();if(auth&&correlation)assert.ok(verifySoulMeshResponse(message,body as SoulMeshMessage,secret),JSON.stringify(body));return {status:response.status,body};};
  return {...await send(),message,send};
 };
 assert.equal((await call({},false)).status,401);assert.equal((await call({},true,false)).status,401);
 const registry=await fetch(endpoint).then(r=>r.json());
 const valid=await call({});
 if(phase==='disabled'||phase==='invalid-source'){
  assert.equal(valid.status,501);assert.ok(!registry.executableCapabilities.includes('learning.affinity.inspect@1.0.0'));console.log('RAVANA_DISABLED '+JSON.stringify({phase,status:valid.status,advertised:false}));return;
 }
 const rejected=await call({input:[1],target:[2]});assert.equal(rejected.status,400);assert.equal(rejected.body.kind,'error');
 assert.equal(valid.status,200);assert.equal(valid.body.kind,'response');const payload=valid.body.payload;assert.equal(payload.correlationId,valid.message.correlationId);assert.equal(payload.readOnly,true);assert.equal(payload.learningEffect,'NOT_REQUESTED');assert.equal(payload.ravanaReflection.status,'VERIFIED');assert.equal(payload.ravanaReflection.nativeScope,'SOURCE_DERIVED_AGGREGATION_EMPTY_HISTORY_GUARD_ONLY');
 assert.ok(payload.steps.every((s:any)=>!('result' in s)&&!('error' in s)));
 assert.ok(!payload.primitivesObserved.includes('neural.learn'));assert.equal(payload.ravanaReflection.intentionalSkips,1);assert.equal(payload.ravanaReflection.ambiguousEffects,0);
 if(phase==='healthy'){assert.equal(payload.ravanaReflection.native.total_failures,0);assert.ok(payload.primitivesObserved.includes('neural.parameters')&&payload.primitivesObserved.includes('sara.capabilities'));}
 if(phase==='n07-unreachable'){assert.equal(payload.ravanaReflection.native.total_failures,1);assert.deepEqual(payload.ravanaReflection.native.most_common_categories,[['technical_error',1]]);assert.ok(!payload.primitivesObserved.includes('neural.parameters'));assert.ok(payload.primitivesObserved.includes('sara.capabilities'));}
 assert.ok(registry.executableCapabilities.includes('learning.affinity.inspect@1.0.0'));assert.equal((await valid.send()).status,409);console.log('RAVANA_REAL_MESH '+JSON.stringify({phase,payload,authenticatedResponseId:valid.body.id,unauthorized:401,correlationMismatch:401,vectorsRejected:400,replay:409,registryAdvertises:true}));
});
