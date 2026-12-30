import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {createSoulMeshMessage,type SoulMeshMessage} from '../soul-mesh/SoulMeshProtocol';
import {createSoulMeshNonce,signSoulMeshMessage,verifySoulMeshResponse} from '../soul-mesh/SoulMeshHmac';
const enabled=process.env.SOUL_N06_LOCAL_CW_PROOF==='true';
test('real N06 Mesh context ranking executes exact upstream source and rejects false substring selection',{skip:!enabled},async()=>{
 const endpoint=process.env.N06_TEST_URL??'';
 assert.equal(new URL(endpoint).hostname,'127.0.0.1');
 const secret=process.env.SOUL_MESH_HMAC_SECRET??'';assert.ok(secret.length>=32);
 const call=async(capability:string,payload:unknown,auth=true)=>{
  const nonce=createSoulMeshNonce();
  const message=createSoulMeshMessage({source:'N05',target:'N06',kind:'request',capability,payload,transport:'HTTP',meta:{runtime:'local-proof',transport:'HTTP',encoding:'json',version:'1.1.0',nonce}});
  message.nonce=nonce;
  const r=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json','x-soul-mesh-nonce':nonce,'x-soul-correlation-id':message.correlationId,'x-soul-mesh-hmac':auth?signSoulMeshMessage(message,secret,nonce):'invalid'},body:JSON.stringify(message)});
  const body=await r.json();if(auth)assert.ok(verifySoulMeshResponse(message,body as SoulMeshMessage,secret));
  return {status:r.status,body,message};
 };
 const cap='support.context.rank@1.0.0';
 const candidates=[
  {id:'wall',content:'parede azul'},
  {id:'full',content:'rede memória temporal'},
  {id:'partial',content:'rede neural'},
  {id:'irrelevant',content:'texto de culinária'},
 ];
 const input={query:'rede memória',topK:2,candidates};
 assert.equal((await call(cap,input,false)).status,401);
 assert.equal((await call(cap,{...input,candidates:[candidates[0],candidates[0]]})).status,400);
 assert.equal((await call(cap,{...input,query:'!!!'})).status,400);
 const got=await call(cap,input);
 assert.equal(got.status,200);assert.equal(got.body.kind,'response');
 const data=got.body.payload;
 assert.equal(data.status,'VERIFIED');assert.equal(data.correlationId,got.message.correlationId);
 assert.deepEqual(data.selectedIds,['full','partial']);
 assert.deepEqual(data.ranked.map((x:any)=>x.id),['full','partial','wall','irrelevant']);
 assert.equal(data.ranked[0].nativeScore,2/3);
 assert.equal(data.ranked[1].nativeScore,1/3);
 assert.equal(data.ranked[2].nativeScore,1/3);
 assert.equal(data.ranked[2].relation,'SUBSTRING_ONLY_UNCONFIRMED');
 assert.equal(data.ranked[3].relation,'NO_LEXICAL_SIGNAL');
 assert.equal(data.ranked[0].contentSHA256,createHash('sha256').update(candidates[1].content).digest('hex'));
 assert.ok(!JSON.stringify(data).includes('parede azul')&&!JSON.stringify(data).includes('rede memória temporal'));
 const punctuation=await call(cap,{query:'rede!',candidates:[{id:'real',content:'rede neural'}]});
 assert.equal(punctuation.body.payload.ranked[0].nativeScore,0);assert.equal(punctuation.body.payload.ranked[0].relation,'NORMALIZED_TOKEN_ONLY');
 const unicode=await call(cap,{query:'café',candidates:[{id:'nfd',content:'cafe\u0301'},{id:'x',content:'cafeteria'}]});
 assert.deepEqual(unicode.body.payload.selectedIds,['nfd']);assert.equal(unicode.body.payload.ranked[0].nativeScore,0);
 const none=await call(cap,{query:'desconhecido',candidates});
 assert.deepEqual(none.body.payload.selectedIds,[]);assert.equal(none.body.payload.ranked.length,4);
 const legacy=await call('support.context',{old:'echo'});
 assert.equal(legacy.status,200);assert.deepEqual(legacy.body.payload.input,{old:'echo'});
 const registry=await fetch(endpoint).then(r=>r.json());
 assert.ok(registry.executableCapabilities.includes(cap));
 console.log('CONTEXT_REAL_MESH '+JSON.stringify({correlationId:data.correlationId,count:data.ranked.length,selectedIds:data.selectedIds,nativeScores:data.ranked.map((r:any)=>r.nativeScore),legacyPreserved:true,unauthorized:401,duplicatesRejected:400,emptyRequired:400,registryAdvertises:true}));
});
