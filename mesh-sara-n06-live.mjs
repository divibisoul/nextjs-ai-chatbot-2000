import assert from 'node:assert/strict';
import {saraCapabilities,saraState,saraCycle,saraTrace,saraConfigured} from './lib/sara/SARAClient.ts';
import {sendFromN06} from './lib/soul-mesh/N06PeerAdapter.ts';
const scenario=process.env.SCENARIO;
if(scenario==='active'){
 assert.ok(saraConfigured());
 const cap=await saraCapabilities('n06-active-cap');assert.equal(cap.service,'SARA');
 const cycle=await saraCycle('preservar autonomia e validar resultado','n06-active-cycle',{client:'n06'});
 assert.equal(cycle.cycle_id,'n06-active-cycle');
 const a=await saraTrace('n06-active-cycle');assert.equal(a.integrity,true);
 const p={input:'preservar autonomia e validar resultado',cycle_id:'n06-replay-cycle'};
 const first=await sendFromN06('N01','sara.cycle@1.0.0',p,17000,'n06-replay-corr','n06-replay-corr',0,'hd-same-operation-id');
 assert.equal(first.owner,'SARA');assert.equal(first.upstreamCorrelationVerified,true);
 await assert.rejects(sendFromN06('N01','sara.cycle@1.0.0',p,17000,'n06-replay-corr','n06-replay-corr',0,'hd-same-operation-id'));
 const trace=await saraTrace('n06-replay-cycle');
 assert.equal(trace.entries.filter(e=>e.decision.event==='cycle_start').length,1);
 console.log('N06_ACTIVE_REAL_MESH '+JSON.stringify({cycle:cycle.cycle_id,trace:trace.integrity,replayStarts:1,firstReceipt:{owner:first.owner,gateway:first.gateway}}));
}else if(scenario==='shadow'||scenario==='canary'||scenario==='direct'){
 assert.ok(saraConfigured());
 assert.equal((await saraCapabilities('n06-'+scenario+'-caps')).service,'SARA');
 const s=await saraState('n06-'+scenario+'-state');assert.equal(s.trace_valid,true);
 console.log('N06_'+scenario.toUpperCase()+'_REAL PASS');
}else if(scenario==='unavailable'){
 await assert.rejects(saraCapabilities('n06-no-fallback'));
 console.log('N06_ACTIVE_NO_DIRECT_FALLBACK PASS');
}else throw new Error('unknown scenario');
