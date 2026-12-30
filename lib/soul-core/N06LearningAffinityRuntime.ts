import { randomUUID } from 'node:crypto';
import { sendFromN06, type N06Peer } from '../soul-mesh/N06PeerAdapter';
import { saraCapabilities } from '../sara/SARAClient';
import { reflectN06Learning, n06LearningEffect, type N06RavanaReflection } from './N06RavanaReflection';
import { observeN06StructuralGate,noStructuralGate,type N06LearningStructuralGate } from './N06LearningStructuralGate';

export type N06ObservedLearningPrimitive =
  | 'neural.learn'
  | 'neural.forward'
  | 'neural.parameters'
  | 'sara.capabilities'
  | 'sara.ccro.validate';

export type N06LearningAffinityInput = {
  input?: number[];
  target?: number[];
  correlationId?: string;
};

export type N06LearningAffinityStep = {
  nucleus: N06Peer | 'SARA';
  capability: N06ObservedLearningPrimitive;
  status: 'executed' | 'blocked' | 'skipped';
  result?: unknown;
  error?: string;
};

export type N06LearningAffinityResult = {
  correlationId: string;
  primitivesObserved: N06ObservedLearningPrimitive[];
  steps: N06LearningAffinityStep[];
  learningExecuted: boolean;
  learningEffect: ReturnType<typeof n06LearningEffect>;
  learningDurability: 'NOT_ESTABLISHED';
  structuralGate: N06LearningStructuralGate;
  learningAuthorization: 'NOT_REQUESTED'|'BLOCKED_STRUCTURAL_GATE'|'BLOCKED_N07_DIMENSION'|'LACUNA_ACTION_BOUND_PERMIT_UNAVAILABLE';
  ravanaReflection?: N06RavanaReflection;
};

/**
 * Composes only learning primitives that have concrete owners in the live Mesh.
 *
 * N06 remains the composition layer. N07 owns neural execution; SARA owns its
 * governance/capability surface. This function never reimplements either.
 */
export function validateLearningVectors(input?: number[], target?: number[]): void {
  const hasInput=Array.isArray(input)&&input.length>0,hasTarget=Array.isArray(target)&&target.length>0;
  if(hasInput!==hasTarget)throw new Error('N06_LEARNING_AFFINITY_INPUT_TARGET_MUST_BE_PAIRED');
  for(const vector of [input,target]){
    if(vector===undefined)continue;
    if(!Array.isArray(vector))throw new Error('N06_LEARNING_AFFINITY_FINITE_VECTORS_REQUIRED');
    if(vector.length>4096)throw new Error('N06_LEARNING_AFFINITY_VECTOR_BOUND');
    for(let i=0;i<vector.length;i++)if(!Object.hasOwn(vector,i)||typeof vector[i]!=='number'||!Number.isFinite(vector[i]))throw new Error('N06_LEARNING_AFFINITY_FINITE_VECTORS_REQUIRED');
  }
  if(hasInput&&hasTarget&&input!.length!==target!.length)throw new Error('N06_LEARNING_AFFINITY_DIMENSION_MISMATCH');
}
const record=(v:unknown):Record<string,unknown>|undefined=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:undefined;

export async function executeN06LearningAffinity(request:N06LearningAffinityInput={}):Promise<N06LearningAffinityResult>{
  // Before any external operation, validate and snapshot. No vectors are sent
  // until an actual action-bound owner authorization contract exists.
  validateLearningVectors(request.input,request.target);
  const input=request.input?.slice()??[],target=request.target?.slice()??[];
  const trainingRequested=input.length>0&&target.length>0;
  const correlationId=request.correlationId?.trim()||randomUUID();
  if(correlationId.length>512||/[\x00-\x1f\x7f]/.test(correlationId))throw new Error('N06_LEARNING_CORRELATION_INVALID');
  const steps:N06LearningAffinityStep[]=[];
  let structuralGate=noStructuralGate();
  let learningAuthorization:N06LearningAffinityResult['learningAuthorization']='NOT_REQUESTED';
  let neuralSize:number|undefined;
  try{
    if(trainingRequested&&Buffer.byteLength((process.env.SOUL_MESH_HMAC_SECRET??'').trim(),'utf8')<32)throw new Error('N07_PARAMETERS_AUTH_REQUIRED');
    const response=await sendFromN06('N07','neural.parameters',{values:[]},15000,correlationId);
    const native=record(response),raw=record(native?.metadata)?.parameters;
    if(native?.status!=='ok'||typeof raw!=='string'||raw.length>65536)throw new Error('N07_PARAMETERS_UNCONFIRMED');
    const size=record(JSON.parse(raw))?.size;
    if(typeof size!=='number'||!Number.isSafeInteger(size)||size<1)throw new Error('N07_PARAMETERS_SIZE_INVALID');
    neuralSize=size;
    steps.push({nucleus:'N07',capability:'neural.parameters',status:'executed',result:response});
  }catch(error){steps.push({nucleus:'N07',capability:'neural.parameters',status:'blocked',error:error instanceof Error?error.message:String(error)});}
  try{const response=await saraCapabilities(correlationId);steps.push({nucleus:'SARA',capability:'sara.capabilities',status:'executed',result:response});}
  catch(error){steps.push({nucleus:'SARA',capability:'sara.capabilities',status:'blocked',error:error instanceof Error?error.message:String(error)});}
  if(trainingRequested){
    structuralGate=await observeN06StructuralGate(correlationId);
    if(structuralGate.state==='PASS')steps.push({nucleus:'SARA',capability:'sara.ccro.validate',status:'executed',result:structuralGate});
    else steps.push({nucleus:'SARA',capability:'sara.ccro.validate',status:'blocked',result:structuralGate,error:structuralGate.reason});
    // The historical structural prerequisite is restored. Its PASS is not a
    // decision on these exact input/target vectors. N07's generic receiver
    // has no action-bound owner authorization receipt/one-use consumption.
    // Do not manufacture a permit; there is deliberately no dispatch here.
    let reason:string;
    if(structuralGate.state!=='PASS'){learningAuthorization='BLOCKED_STRUCTURAL_GATE';reason='SARA_CCRO_STRUCTURAL_GATE_REQUIRED';}
    else if(neuralSize!==input.length){learningAuthorization='BLOCKED_N07_DIMENSION';reason='N07_NEURAL_SIZE_UNCONFIRMED_OR_MISMATCH';}
    else{learningAuthorization='LACUNA_ACTION_BOUND_PERMIT_UNAVAILABLE';reason='N07_ACTION_BOUND_LEARNING_AUTHORIZATION_UNAVAILABLE';}
    steps.push({nucleus:'N07',capability:'neural.learn',status:'skipped',error:reason});
  }else steps.push({nucleus:'N07',capability:'neural.learn',status:'skipped',error:'training vectors were not supplied'});
  const result:N06LearningAffinityResult={correlationId,primitivesObserved:steps.filter(s=>s.status==='executed').map(s=>s.capability),steps,learningExecuted:false,learningEffect:n06LearningEffect(steps),learningDurability:'NOT_ESTABLISHED',structuralGate,learningAuthorization};
  if(process.env.N06_RAVANA_PYTHON||process.env.N06_RAVANA_BRIDGE||process.env.N06_RAVANA_BRIDGE_SHA256)result.ravanaReflection=await reflectN06Learning(steps,result.learningEffect);
  return result;
}
