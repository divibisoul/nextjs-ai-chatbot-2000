import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { parseN06ContextRanking, rankN06Context } from './N06ContextRanking';
test('duplicate identity and empty query fail before external execution',()=>{
 assert.throws(()=>parseN06ContextRanking({query:'rede',candidates:[{id:'x',content:'rede'},{id:'x',content:'a'}]}),/DUPLICATE/);
 assert.throws(()=>parseN06ContextRanking({query:'!!!',candidates:[{id:'x',content:'rede'}]}),/QUERY/);
});
test('when native proof unavailable preserve all candidates without selection',async()=>{
 const report=await rankN06Context({query:'rede',candidates:[{id:'first',content:'rede'},{id:'second',content:'parede'}]},'test');
 assert.equal(report.status,'OPTION_DISABLED');assert.deepEqual(report.selectedIds,[]);
 assert.deepEqual(report.ranked.map(x=>x.id),['first','second']);
 assert.ok(report.ranked.every(x=>x.nativeScore===null));
});

test('bounds reject oversized candidate and impossible selection count',()=>{
 assert.throws(()=>parseN06ContextRanking({query:'rede',candidates:[{id:'a',content:'x'.repeat(8193)}]}),/CANDIDATE/);
 assert.throws(()=>parseN06ContextRanking({query:'rede',candidates:[{id:'a',content:'x'}],topK:2}),/TOPK/);
});
test('native observer failure preserves identity and does not claim selection',async()=>{
 const before={...process.env};
 process.env.N06_CW_PYTHON='/unavailable-python';
 process.env.N06_CW_BRIDGE='/unavailable-bridge';
 process.env.N06_CW_BRIDGE_SHA256='0'.repeat(64);
 try{
  const report=await rankN06Context({query:'rede',candidates:[{id:'same',content:'rede neural'}]},'local-case');
  assert.equal(report.status,'UNCONFIRMED');assert.deepEqual(report.selectedIds,[]);
  assert.equal(report.ranked[0].id,'same');assert.equal(report.ranked[0].relation,'UNCONFIRMED');
  assert.equal(report.ranked[0].exactTokenMatches,1);assert.equal(report.ranked[0].nativeScore,null);
 }finally{
  for(const key of ['N06_CW_PYTHON','N06_CW_BRIDGE','N06_CW_BRIDGE_SHA256']){
   if(before[key]===undefined)delete process.env[key];else process.env[key]=before[key];
  }
 }
});

test('reject malformed scalar before native scorer or digest',()=>{
 assert.throws(()=>parseN06ContextRanking({query:'rede',candidates:[{id:'x',content:'\ud800'}]}),/CANDIDATE/);
 assert.throws(()=>parseN06ContextRanking({query:'rede\ud800',candidates:[{id:'x',content:'x'}]}),/QUERY/);
});

test('forged bridge supplied with matching caller-configured digest is not accepted',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'n06-rank-'));const path=join(dir,'fake.py');const forged='raise Exception("must not execute forged source")';
 await writeFile(path,forged); const keys=['N06_CW_PYTHON','N06_CW_BRIDGE','N06_CW_BRIDGE_SHA256'] as const;const before=keys.map(k=>process.env[k]);
 try{process.env.N06_CW_PYTHON='/usr/bin/python3';process.env.N06_CW_BRIDGE=path;process.env.N06_CW_BRIDGE_SHA256=createHash('sha256').update(forged).digest('hex');const report=await rankN06Context({query:'rede',candidates:[{id:'x',content:'rede'}]},'forged');assert.equal(report.status,'UNCONFIRMED');assert.deepEqual(report.selectedIds,[]);assert.equal(report.ranked[0].nativeScore,null);}
 finally{keys.forEach((k,i)=>{if(before[i]===undefined)delete process.env[k];else process.env[k]=before[i]});await rm(dir,{recursive:true,force:true});}
});
