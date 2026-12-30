import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, statSync, realpathSync } from 'node:fs';
import { isAbsolute, resolve, dirname } from 'node:path';
import type { N06LearningAffinityStep } from './N06LearningAffinityRuntime';

const SOURCE_PIN='c5d5095b2f918657b9261a6b958e2f4f013305cb';
const SOURCE_SHA='9506191fa458d386cae7b908ed4a618ab47f44b1bfd639fd8e155214edcc297a';
const BRIDGE_SHA='a5b90986ca3f067219ea9e6d850b4fd7f2d5f9e61cf3a5debd659510a11901c7';
const NATIVE_SCOPE='SOURCE_DERIVED_AGGREGATION_EMPTY_HISTORY_GUARD_ONLY';
export const RAVANA_INSPECT='learning.affinity.inspect@1.0.0' as const;
type Effect='NOT_REQUESTED'|'NOT_ATTEMPTED'|'ACKNOWLEDGED_BY_N07'|'UNCONFIRMED_DO_NOT_RETRY';
type RecordOfFailure={analysis:{failure_category:'technical_error';lessons_learned:string[]}};
type NativeInsights={total_failures:number;most_common_categories:['technical_error',number][];lessons_learned:string[];improvement_trends:unknown[]};
export type N06RavanaReflection={status:'OPTION_DISABLED'|'VERIFIED'|'UNCONFIRMED'|'UNCONFIRMED_BUSY';sourcePin:string;sourceSHA256:string;scope:string;observedSteps:number;projectedFailures:number;guardBlocks:number;ambiguousEffects:number;intentionalSkips:number;unavailableRelations:number;unconfirmedSteps:number;effect:Effect;native?:NativeInsights;nativeScope?:string;bridgeSHA256?:string};
let inFlight=0;
const digest=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
function boundedRead(path:string,max:number){const info=statSync(path);if(!info.isFile()||info.size>max)throw new Error('RAVANA_FILE_LIMIT');const bytes=readFileSync(path);if(bytes.length>max)throw new Error('RAVANA_FILE_LIMIT');return bytes;}
function verifiedConfig(){
 const python=process.env.N06_RAVANA_PYTHON??'',bridge=process.env.N06_RAVANA_BRIDGE??'',sha=process.env.N06_RAVANA_BRIDGE_SHA256??'';
 if(!isAbsolute(python)||!isAbsolute(bridge)||sha.toLowerCase()!==BRIDGE_SHA||realpathSync(python)!==realpathSync('/usr/bin/python3'))throw new Error('RAVANA_CONFIG_UNCONFIRMED');
 const verifiedPath=realpathSync(bridge),bytes=boundedRead(verifiedPath,65536);
 if(digest(bytes)!==BRIDGE_SHA)throw new Error('RAVANA_BRIDGE_MISMATCH');
 const source=resolve(dirname(verifiedPath),'../soul-upstream/ravana/modules/failure_learning_system.py');
 if(digest(boundedRead(source,131072))!==SOURCE_SHA)throw new Error('RAVANA_SOURCE_MISMATCH');
 return {verifiedPath,bytes};
}
export function n06RavanaConfigured():boolean{try{verifiedConfig();return true;}catch{return false;}}
export function n06LearningEffect(steps:readonly N06LearningAffinityStep[]):Effect{
 const step=steps.find(s=>s.capability==='neural.learn');
 if(step?.status==='executed')return 'ACKNOWLEDGED_BY_N07';
 if(step?.status==='blocked')return 'UNCONFIRMED_DO_NOT_RETRY';
 return step?.status==='skipped'&&step.error==='training vectors were not supplied'?'NOT_REQUESTED':'NOT_ATTEMPTED';
}
function project(steps:readonly N06LearningAffinityStep[]){
 const records:RecordOfFailure[]=[];let guardBlocks=0,ambiguousEffects=0,intentionalSkips=0,unavailableRelations=0,unconfirmedSteps=0;
 for(const step of steps){
  if(step.status==='executed')continue;
  const err=step.error??'';
  if(/^SARA_HTTP_(401|403)(:|$)/.test(err)||/^N06_MESH_HTTP_(401|403)$/.test(err)||err==='SARA_CCRO_STRUCTURAL_GATE_UNCONFIRMED'||err==='SARA_CCRO_STRUCTURAL_GATE_REQUIRED'||err==='N07_ACTION_BOUND_LEARNING_AUTHORIZATION_UNAVAILABLE'||err==='N07_NEURAL_SIZE_UNCONFIRMED_OR_MISMATCH'||err==='N07_PARAMETERS_AUTH_REQUIRED'){guardBlocks++;continue;}
  if(step.capability==='neural.learn'&&step.status==='blocked'){ambiguousEffects++;continue;}
  if(step.status==='skipped'){intentionalSkips++;continue;}
  // Missing configuration or unverified identity is not an observed failure
  // of the owner or its neural system. Preserve separate states, no category.
  if(/^(N06_PEER_NOT_CONFIGURED:|SARA_NOT_CONFIGURED|SOUL_MESH_AUTH_NOT_CONFIGURED:)/.test(err)){unavailableRelations++;continue;}
  if(/^(fetch failed$|N06_MESH_HTTP_(429|5\d\d)$|SARA_HTTP_(429|5\d\d)(:|$)|This operation was aborted$)/.test(err)){
   records.push({analysis:{failure_category:'technical_error',lessons_learned:['OBSERVED_PROVIDER_TRANSPORT_OR_SERVICE_FAILURE']}});continue;
  }
  unconfirmedSteps++;
 }
 return {records,guardBlocks,ambiguousEffects,intentionalSkips,unavailableRelations,unconfirmedSteps};
}
function runBridge(bridge:string,verifiedCode:string,input:string):Promise<string>{
 return new Promise((resolve,reject)=>{
  const child=execFile('/usr/bin/python3',['-I','-B','-c','import sys; __file__=sys.argv[1]; exec(compile(sys.argv[2], __file__, "exec"))',bridge,verifiedCode],{env:{LANG:'C',NODE_ENV:'production'},timeout:3000,maxBuffer:64*1024,encoding:'utf8'},(err,out)=>err?reject(new Error('RAVANA_NATIVE_UNAVAILABLE')):resolve(out));
  child.stdin?.on('error',()=>{});child.stdin?.end(input);
 });
}
export async function reflectN06Learning(steps:readonly N06LearningAffinityStep[],effect:Effect):Promise<N06RavanaReflection>{
 const bounded=steps.length<=16;
 const {records,guardBlocks,ambiguousEffects,intentionalSkips,unavailableRelations,unconfirmedSteps}=project(bounded?steps:[]);
 const result:N06RavanaReflection={status:'OPTION_DISABLED',sourcePin:SOURCE_PIN,sourceSHA256:SOURCE_SHA,scope:'PER_EXECUTION_OBSERVED_STEP_AGGREGATION_NOT_ROOT_CAUSE_AUTHORIZATION_OR_PROTOTYPE_LEARNING',observedSteps:steps.length,projectedFailures:records.length,guardBlocks,ambiguousEffects,intentionalSkips,unavailableRelations,unconfirmedSteps,effect};
 if(!process.env.N06_RAVANA_PYTHON&&!process.env.N06_RAVANA_BRIDGE&&!process.env.N06_RAVANA_BRIDGE_SHA256)return result;
 result.status='UNCONFIRMED';if(!bounded)return result;
 if(inFlight>=2){result.status='UNCONFIRMED_BUSY';return result;}inFlight++;
 try{
  const {verifiedPath,bytes}=verifiedConfig();
  const input=JSON.stringify(records);if(Buffer.byteLength(input)>16384)return result;
  const parsed=JSON.parse(await runBridge(verifiedPath,bytes.toString('utf8'),input));const native=parsed?.result as NativeInsights;
  if(parsed?.source_pin!==SOURCE_PIN||parsed?.source_sha256!==SOURCE_SHA||parsed?.scope!==NATIVE_SCOPE||native?.total_failures!==records.length||!Array.isArray(native.most_common_categories)||!Array.isArray(native.lessons_learned)||!Array.isArray(native.improvement_trends)||native.improvement_trends.length!==0)return result;
  const counts=new Map<string,number>();for(const r of records){const c=r.analysis.failure_category;counts.set(c,(counts.get(c)??0)+1);}
  if(native.most_common_categories.length!==counts.size||new Set(native.most_common_categories.map(x=>x[0])).size!==counts.size||native.most_common_categories.some(x=>!Array.isArray(x)||counts.get(x[0])!==x[1]))return result;
  const facts=[...new Set(records.flatMap(r=>r.analysis.lessons_learned))].sort();if(JSON.stringify([...native.lessons_learned].sort())!==JSON.stringify(facts))return result;
  result.native=native;result.status='VERIFIED';result.nativeScope=NATIVE_SCOPE;result.bridgeSHA256=BRIDGE_SHA;return result;
 }catch{return result;}finally{inFlight--;}
}
