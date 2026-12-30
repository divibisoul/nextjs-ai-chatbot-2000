import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { reflectN06Learning,n06RavanaConfigured,n06LearningEffect } from './N06RavanaReflection';
import type { N06LearningAffinityStep } from './N06LearningAffinityRuntime';
const enabled=process.env.SOUL_N06_RAVANA_CURRENT_NATIVE==='true';
const steps:N06LearningAffinityStep[]=[
 {nucleus:'N07',capability:'neural.parameters',status:'blocked',error:'fetch failed'},
 {nucleus:'N07',capability:'neural.parameters',status:'blocked',error:'N06_MESH_HTTP_503'},
 {nucleus:'SARA',capability:'sara.capabilities',status:'blocked',error:'SARA_HTTP_401:private-token'},
 {nucleus:'N07',capability:'neural.learn',status:'blocked',error:'uncertain-private'},
 {nucleus:'N07',capability:'neural.learn',status:'skipped',error:'training vectors were not supplied'},
 {nucleus:'N07',capability:'neural.parameters',status:'blocked',error:'N06_PEER_NOT_CONFIGURED:N07'},
 {nucleus:'SARA',capability:'sara.capabilities',status:'blocked',error:'unconfirmed-private'},
];
test('source-derived native aggregation excludes guards, missing peers, skips and uncertainty', {skip:!enabled},async()=>{
 assert.equal(n06RavanaConfigured(),true);
 const report=await reflectN06Learning(steps,'UNCONFIRMED_DO_NOT_RETRY');
 assert.equal(report.status,'VERIFIED');assert.equal(report.projectedFailures,2);assert.equal(report.guardBlocks,1);assert.equal(report.ambiguousEffects,1);assert.equal(report.intentionalSkips,1);assert.equal(report.unavailableRelations,1);assert.equal(report.unconfirmedSteps,1);
 assert.deepEqual(report.native,{total_failures:2,most_common_categories:[['technical_error',2]],lessons_learned:['OBSERVED_PROVIDER_TRANSPORT_OR_SERVICE_FAILURE'],improvement_trends:[]});
 assert.equal(report.nativeScope,'SOURCE_DERIVED_AGGREGATION_EMPTY_HISTORY_GUARD_ONLY');assert.equal(report.effect,'UNCONFIRMED_DO_NOT_RETRY');assert.ok(!JSON.stringify(report).includes('private'));
 const empty=await reflectN06Learning([], 'NOT_REQUESTED');assert.equal(empty.status,'VERIFIED');assert.deepEqual(empty.native,{total_failures:0,most_common_categories:[],lessons_learned:[],improvement_trends:[]});
});
test('skipped/missing peer never appears as an observed owner failure',async()=>{
 const report=await reflectN06Learning([steps[4],steps[5]],'NOT_REQUESTED');assert.equal(report.projectedFailures,0);assert.equal(report.intentionalSkips,1);assert.equal(report.unavailableRelations,1);assert.equal(n06LearningEffect([steps[4]]),'NOT_REQUESTED');assert.equal(n06LearningEffect([steps[3]]),'UNCONFIRMED_DO_NOT_RETRY');
});
test('forged self-asserted digest cannot execute and leaves owner effect intact',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'ravana-fixture-'));const fake=join(dir,'fake.py'), marker=join(dir,'executed');const code=`open(${JSON.stringify(marker)}, 'w').write('must never execute')`;
 const old={...process.env};try{await writeFile(fake,code);process.env.N06_RAVANA_PYTHON='/usr/bin/python3';process.env.N06_RAVANA_BRIDGE=fake;process.env.N06_RAVANA_BRIDGE_SHA256=createHash('sha256').update(code).digest('hex');assert.equal(n06RavanaConfigured(),false);const report=await reflectN06Learning([], 'ACKNOWLEDGED_BY_N07');assert.equal(report.status,'UNCONFIRMED');assert.equal(report.effect,'ACKNOWLEDGED_BY_N07');assert.equal(report.native,undefined);await assert.rejects(import('node:fs/promises').then(fs=>fs.stat(marker)));}
 finally{for(const key of ['N06_RAVANA_PYTHON','N06_RAVANA_BRIDGE','N06_RAVANA_BRIDGE_SHA256']){if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];}await rm(dir,{recursive:true,force:true});}
});
