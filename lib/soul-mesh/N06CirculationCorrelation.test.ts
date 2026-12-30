import assert from 'node:assert/strict';
(async()=>{
 process.env.SOUL_MESH_N01_URL='http://127.0.0.1:12345/api/soul-mesh';
 Reflect.set(process.env,'NODE_ENV','test');delete process.env.SOUL_MESH_HMAC_SECRET;
 const {sendTo}=await import('./peer-client');let calls=0;
 const old=globalThis.fetch;
 globalThis.fetch=async (_url,init)=>{calls++;const m=JSON.parse(String(init?.body));assert.equal(m.source,'N06');assert.equal(m.correlationId,'explicit-origin-correlation');assert.equal(new Headers(init?.headers).get('x-soul-correlation-id'),'explicit-origin-correlation');return new Response(JSON.stringify({...m,id:'reply',source:'N01',target:'N06',kind:'response',timestamp:Date.now()}))};
 try{
  const r=await sendTo('N01','soul.event.deliver@1.0.0',{},1000,'explicit-origin-correlation');
  assert.equal(r.correlationId,'explicit-origin-correlation');
  await assert.rejects(sendTo('N01','soul.event.deliver@1.0.0',{},1000,'bad\nidentifier'),/CORRELATION/);
  assert.equal(calls,1);
 }finally{globalThis.fetch=old}
 console.log('PASS native N06 correlation explicitly preserved, invalid rejected');
})().catch(e=>{console.error(e);process.exitCode=1});
