export type SaraFederatedContext = {
  session_id?: string;
  client?: string;
  research_snippets?: string[];
  user_feedback_refs?: string[];
  pipeline?: Record<string, unknown>;
  probabilistic?: Record<string, unknown>;
  scenarios?: Array<{ name: string; note: string }>;
} & Record<string, unknown>;

import type { ChatMessage } from '@/lib/types';
import { sendFromN06 } from '../soul-mesh/N06PeerAdapter';

const BASE_URL = () => (process.env.SARA_BASE_URL ?? '').trim().replace(/\/$/, '');
const TOKEN = () => (process.env.SARA_API_TOKEN ?? '').trim();

import { saraMeshConfigured,saraMeshMode as mode,selectSaraMesh as selectMesh,saraMeshRoute as meshRoute,saraMeshRelay,saraShadowRead } from './SaraMeshRouting';
const send=(cap:string,payload:Record<string,unknown>,correlationId:string)=>sendFromN06('N01',cap,payload,17000,correlationId,correlationId,0);
const relaySara=(cap:string,payload:Record<string,unknown>,correlationId:string)=>saraMeshRelay(send,cap,payload,correlationId);
const shadowRead=(cap:string,payload:Record<string,unknown>,corr:string,primary:Record<string,unknown>)=>saraShadowRead(send,cap,payload,corr,primary);
export function saraConfigured():boolean{return saraMeshConfigured(Boolean(BASE_URL()&&TOKEN()));}

export function saraChatEnabled(): boolean {
  return (process.env.SARA_ENABLE_CHAT ?? '').trim().toLowerCase() === 'true';
}

export function extractMessageText(message: ChatMessage): string {
  const parts = Array.isArray((message as any)?.parts) ? (message as any).parts : [];
  return parts
    .filter((part: any) => part?.type === 'text' && typeof part?.text === 'string')
    .map((part: any) => part.text)
    .join('\n')
    .trim();
}

export function buildSaraCycleBody(
  input: string,
  cycleId?: string,
  context?: SaraFederatedContext,
): Record<string, unknown> {
  return {
    input,
    cycle_id: cycleId?.trim(),
    ...(context ? { context: { ...context, client: context.client ?? 'n06' } } : {}),
  };
}

export async function saraCycle(input: string, cycleId?: string, context?: SaraFederatedContext) {
  if (!input.trim()) throw new Error('SARA_INPUT_REQUIRED');
  const resolvedCorrelationId = cycleId?.trim() || crypto.randomUUID();
  if(selectMesh('sara.cycle@1.0.0')){const payload=await relaySara('sara.cycle@1.0.0',buildSaraCycleBody(input,resolvedCorrelationId,context),resolvedCorrelationId);if(!payload.cycle_id||typeof payload.final_state!=='string')throw new Error('SARA_INVALID_CYCLE_RESPONSE');return payload;}
  if (!BASE_URL()||!TOKEN()) throw new Error('SARA_NOT_CONFIGURED');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(`${BASE_URL()}/v1/cycle`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${TOKEN()}`,
        'content-type': 'application/json',
        accept: 'application/json',
        'X-Correlation-ID': resolvedCorrelationId,
      },
      body: JSON.stringify(buildSaraCycleBody(input, resolvedCorrelationId, context)),
      signal: controller.signal,
      cache: 'no-store',
    });

    let payload: any = null;
    try { payload = await response.json(); } catch { payload = null; }

    if (!response.ok) {
      const detail = payload?.error?.message ?? payload?.error ?? (`HTTP_${response.status}`);
      throw new Error(`SARA_HTTP_${response.status}:${detail}`);
    }
    if (!payload?.cycle_id || typeof payload?.final_state !== 'string') {
      throw new Error('SARA_INVALID_CYCLE_RESPONSE');
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
}


type SaraAuxRequestOptions = {
  method?: 'GET' | 'POST';
  body?: unknown;
  correlationId?: string;
  auth?: boolean;
};

async function saraAuxRequest(path: string, options: SaraAuxRequestOptions = {}): Promise<Record<string, unknown>> {
  const correlationId = options.correlationId?.trim() || crypto.randomUUID();
  const mapping=meshRoute(path,options.body);
  if(mode()==='active'&&!mapping)throw new Error('SARA_MESH_ROUTE_UNSUPPORTED');
  if(mapping&&selectMesh(mapping.capability))return relaySara(mapping.capability,mapping.payload,correlationId);
  const baseUrl = BASE_URL();
  const token = TOKEN();
  const requiresAuth = options.auth !== false;
  if (!baseUrl || (requiresAuth && !token)) throw new Error('SARA_NOT_CONFIGURED');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const headers: Record<string, string> = {
      accept: 'application/json',
      'X-Correlation-ID': correlationId,
    };
    if (requiresAuth) headers.authorization = `Bearer ${token}`;
    if (options.method === 'POST') headers['content-type'] = 'application/json';
    const response = await fetch(baseUrl + path, {
      method: options.method ?? 'GET',
      headers,
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      signal: controller.signal,
      cache: 'no-store',
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const errorPayload = payload && typeof payload === 'object' && !Array.isArray(payload)
        ? (payload as Record<string, unknown>)
        : {};
      const errorValue = errorPayload.error;
      const nestedMessage = errorValue && typeof errorValue === 'object' && 'message' in errorValue
        ? (errorValue as { message?: unknown }).message
        : undefined;
      const detail = nestedMessage ?? errorValue ?? `HTTP_${response.status}`;
      throw new Error(`SARA_HTTP_${response.status}:${String(detail)}`);
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('SARA_INVALID_RESPONSE');
    const echoed = response.headers.get('X-Correlation-ID');
    if (echoed && echoed !== correlationId) throw new Error('SARA_CORRELATION_ID_MISMATCH');
    if(mapping&&(options.method??'GET')==='GET')await shadowRead(mapping.capability,mapping.payload,correlationId,payload as Record<string,unknown>);
    return payload as Record<string, unknown>;
  } finally {
    clearTimeout(timer);
  }
}

export async function saraHealth(): Promise<Record<string, unknown>> {
  return saraAuxRequest('/health', { auth: false });
}

export async function saraCapabilities(correlationId?: string): Promise<Record<string, unknown>> {
  return saraAuxRequest('/v1/capabilities', { correlationId });
}

export async function saraState(correlationId?:string): Promise<Record<string, unknown>> {
  return saraAuxRequest('/v1/state',{correlationId});
}

export async function saraAudit(
  input: string,
  correlationId?: string,
  context?: SaraFederatedContext,
): Promise<Record<string, unknown>> {
  if (!input.trim()) throw new Error('SARA_INPUT_REQUIRED');
  return saraAuxRequest('/v1/audit', {
    method: 'POST',
    body: { input, ...(context ? { context: { ...context, client: context.client ?? 'n06' } } : {}) },
    correlationId,
  });
}

export async function saraRegenerate(
  input: string,
  correlationId?: string,
  context?: SaraFederatedContext,
): Promise<Record<string, unknown>> {
  if (!input.trim()) throw new Error('SARA_INPUT_REQUIRED');
  return saraAuxRequest('/v1/regenerate', {
    method: 'POST',
    body: { input, ...(context ? { context: { ...context, client: context.client ?? 'n06' } } : {}) },
    correlationId,
  });
}


export async function saraTrace(cycleId: string): Promise<Record<string, unknown>> {
  const id = cycleId.trim();
  if (!id) throw new Error('SARA_CYCLE_ID_REQUIRED');
  return saraAuxRequest(`/v1/trace/${encodeURIComponent(id)}`, { correlationId: id });
}

/** Structural domain validation only. This is not an operation authorization. */
export async function saraValidateCCRO(correlationId: string): Promise<Record<string, unknown>> {
  return saraAuxRequest('/v1/ccro/validate', { method: 'POST', body: {}, correlationId });
}

import {saraCCROMeshRequest} from './SaraMeshRouting';

export function saraDescribeCCRO(correlationId:string):Promise<Record<string,unknown>>{
 return saraCCROMeshRequest(send,'describe',{},correlationId);
}
export function saraTransitionCCRO(currentState:string,nextState:string,evidence:Record<string,unknown>,correlationId:string):Promise<Record<string,unknown>>{
 return saraCCROMeshRequest(send,'transition',{current_state:currentState,next_state:nextState,evidence},correlationId);
}
export function saraReopenCCRO(currentState:string,targetState:string,reason:string,provenanceRefs:string[],correlationId:string):Promise<Record<string,unknown>>{
 return saraCCROMeshRequest(send,'reopen',{current_state:currentState,target_state:targetState,reason,provenance_refs:provenanceRefs},correlationId);
}
