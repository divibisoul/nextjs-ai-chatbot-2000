import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, stat, realpath } from 'node:fs/promises';
import { isAbsolute } from 'node:path';

const PIN='6740fc3b69a842ccc49663ac6c371600d0d9fc2e';
const SHA='2c4562a8424dd4fe93bea870a9bbbb2799eaad78441b74f9166d03eb12a51a40';
const MAX_CANDIDATES=64;
const BRIDGE_SHA='82dbb65031506d0b69c2574d10c6961c9a0fc5fa70dc4fe2e0cc0bd398ca31aa';
const scalar=(s:string)=>[...s].every(c=>{const n=c.codePointAt(0)!;return n<0xd800||n>0xdfff;});
const MAX_TOTAL=262144;
const tokens=(text:string)=>text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)??[];
const hash=(text:string)=>createHash('sha256').update(text,'utf8').digest('hex');
type Candidate={id:string;content:string};
type RankingInput={query:string;candidates:Candidate[];topK:number};
type Evidence='WHOLE_TOKEN_OVERLAP'|'NORMALIZED_TOKEN_ONLY'|'SUBSTRING_ONLY_UNCONFIRMED'|'NO_LEXICAL_SIGNAL'|'UNCONFIRMED';
type RankRow={id:string;originalIndex:number;contentSHA256:string;nativeScore:number|null;exactTokenMatches:number;relation:Evidence};
type RankingReport={nucleus:'N06';correlationId:string;status:'VERIFIED'|'OPTION_DISABLED'|'UNCONFIRMED'|'UNCONFIRMED_BUSY';sourcePin:string;sourceSHA256:string;scope:string;querySHA256:string;totalCandidates:number;selectedIds:string[];ranked:RankRow[];readOnly:true};
let inFlight=0;

export function parseN06ContextRanking(value:unknown):RankingInput{
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('N06_CONTEXT_RANK_INPUT_INVALID');
 const p=value as Record<string,unknown>;
 if(Object.keys(p).some(k=>!['query','candidates','topK'].includes(k)))throw new Error('N06_CONTEXT_RANK_INPUT_FIELDS_INVALID');
 if(typeof p.query!=='string'||!scalar(p.query)||Buffer.byteLength(p.query)>2048||tokens(p.query).length<1||tokens(p.query).length>64)throw new Error('N06_CONTEXT_RANK_QUERY_INVALID');
 if(!Array.isArray(p.candidates)||p.candidates.length<1||p.candidates.length>MAX_CANDIDATES)throw new Error('N06_CONTEXT_RANK_CANDIDATES_INVALID');
 const seen=new Set<string>();
 const candidates=p.candidates.map((item:unknown)=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('N06_CONTEXT_RANK_CANDIDATE_INVALID');
  const c=item as Record<string,unknown>;
  if(Object.keys(c).some(k=>!['id','content'].includes(k))||typeof c.id!=='string'||! /^[A-Za-z0-9._:@/-]{1,128}$/.test(c.id)||typeof c.content!=='string'||!scalar(c.content)||Buffer.byteLength(c.content)>8192)throw new Error('N06_CONTEXT_RANK_CANDIDATE_INVALID');
  if(seen.has(c.id))throw new Error('N06_CONTEXT_RANK_DUPLICATE_ID');
  seen.add(c.id);return {id:c.id,content:c.content};
 });
 const topK=p.topK===undefined?Math.min(5,candidates.length):p.topK;
 if(typeof topK!=='number'||!Number.isSafeInteger(topK)||topK<1||topK>candidates.length)throw new Error('N06_CONTEXT_RANK_TOPK_INVALID');
 // Verify wire bound on the exact projected input, excluding identifiers.
 if(Buffer.byteLength(JSON.stringify({query:p.query,candidates:candidates.map(c=>c.content)}))>MAX_TOTAL)throw new Error('N06_CONTEXT_RANK_BYTE_BOUND');
 return {query:p.query,candidates,topK};
}

export function n06ContextRankConfigured():boolean{
 return Boolean(process.env.N06_CW_PYTHON&&process.env.N06_CW_BRIDGE&&process.env.N06_CW_BRIDGE_SHA256?.toLowerCase()===BRIDGE_SHA);
}
function run(python:string,bridge:string,verifiedSource:string,input:string):Promise<string>{
 return new Promise((resolve,reject)=>{
  const child=execFile(python,['-I','-B','-c','import sys; __file__=sys.argv[1]; exec(compile(sys.argv[2], __file__, "exec"))',bridge,verifiedSource],{env:{LANG:'C',NODE_ENV:'production'},timeout:3000,maxBuffer:64*1024,encoding:'utf8'},(err,out)=>err?reject(new Error('NATIVE_CONTEXT_SCORER_UNAVAILABLE')):resolve(out));
  child.stdin?.on('error',()=>{});child.stdin?.end(input);
 });
}
export async function rankN06Context(value:unknown,correlationId:string):Promise<RankingReport>{
 const input=parseN06ContextRanking(value);
 if(typeof correlationId!=='string'||!correlationId.trim()||correlationId.length>512)throw new Error('N06_CONTEXT_RANK_CORRELATION_REQUIRED');
 const queryTokens=new Set(tokens(input.query));
 // Exact token comparison is N06's independent complementary witness; it
 // does not replace or overwrite the original upstream substring score.
 const rows:RankRow[]=input.candidates.map((c,i)=>{
  const own=new Set(tokens(c.content));const exact=[...queryTokens].filter(t=>own.has(t)).length;
  return {id:c.id,originalIndex:i,contentSHA256:hash(c.content),nativeScore:null,exactTokenMatches:exact,relation:'UNCONFIRMED'};
 });
 const report:RankingReport={nucleus:'N06',correlationId,status:'OPTION_DISABLED',sourcePin:PIN,sourceSHA256:SHA,scope:'LEXICAL_RELATION_ONLY_NOT_SEMANTIC_TRUTH_AUTHORIZATION_OR_STORAGE',querySHA256:hash(input.query),totalCandidates:rows.length,selectedIds:[],ranked:rows,readOnly:true};
 const python=process.env.N06_CW_PYTHON??'',bridge=process.env.N06_CW_BRIDGE??'',digest=process.env.N06_CW_BRIDGE_SHA256??'';
 if(!python&&!bridge&&!digest)return report;
 report.status='UNCONFIRMED';
 if(!isAbsolute(python)||!isAbsolute(bridge)||digest.toLowerCase()!==BRIDGE_SHA)return report;
 if(inFlight>=2){report.status='UNCONFIRMED_BUSY';return report}
 inFlight++;
 try{
  const verifiedPath=await realpath(bridge);const info=await stat(verifiedPath);if(!info.isFile()||info.size>65536)return report;
  const verifiedBytes=await readFile(verifiedPath);
  if(verifiedBytes.length>65536||createHash('sha256').update(verifiedBytes).digest('hex')!==BRIDGE_SHA)return report;
  // Execute the verified bytes, never re-open mutable bridge pathname for code. User text remains stdin-only.
  const output=JSON.parse(await run(python,verifiedPath,verifiedBytes.toString('utf8'),JSON.stringify({query:input.query,candidates:input.candidates.map(c=>c.content)})));
  if(output.source_pin!==PIN||output.source_sha256!==SHA||!Array.isArray(output.scores)||output.scores.length!==rows.length)return report;
  const scores:unknown[]=output.scores;
  const checked=scores.every((v,i)=>v&&typeof v==='object'&&(v as any).index===i&&typeof (v as any).score==='number'&&Number.isFinite((v as any).score)&&(v as any).score>=0&&(v as any).score<=1);
  if(!checked)return report;
  const ranked=rows.map((row,i)=>{
   const score=(scores[i] as {index:number;score:number}).score;
   const relation:Evidence=row.exactTokenMatches>0?(score>0?'WHOLE_TOKEN_OVERLAP':'NORMALIZED_TOKEN_ONLY'):score>0?'SUBSTRING_ONLY_UNCONFIRMED':'NO_LEXICAL_SIGNAL';
   return {...row,nativeScore:score,relation};
  }).sort((a,b)=>b.exactTokenMatches-a.exactTokenMatches||b.nativeScore!-a.nativeScore!||a.originalIndex-b.originalIndex);
  // Keep every candidate and original identity. Substring-only matches
  // are retained for review, never promoted as confirmed context.
  report.ranked=ranked;report.selectedIds=ranked.filter(r=>r.exactTokenMatches>0).slice(0,input.topK).map(r=>r.id);report.status='VERIFIED';return report;
 }catch{return report}finally{inFlight--}
}
