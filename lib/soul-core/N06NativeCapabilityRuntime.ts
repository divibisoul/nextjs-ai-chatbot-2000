import { n06RavanaConfigured, n06LearningEffect, RAVANA_INSPECT } from './N06RavanaReflection';
import { executeN06LearningAffinity } from './N06LearningAffinityRuntime';
import { n06ContextRankConfigured, rankN06Context } from './N06ContextRanking';
import { generateText } from 'ai';
import { myProvider } from '@/lib/ai/providers';
import { chatModels } from '@/lib/ai/models';
import { createDocument } from '@/lib/ai/tools/create-document';
import { updateDocument } from '@/lib/ai/tools/update-document';
import { getWeather } from '@/lib/ai/tools/get-weather';
import { requestSuggestions } from '@/lib/ai/tools/request-suggestions';
import { createNucleus06Tools, type Nucleus06ToolContext } from './Nucleus05ToolRegistry';
import type { N06Context } from './N06Processor';
import { n06Processor } from './N06Processor';
import { executeSuperAGICapability } from './N06SuperAGIBridge';
import { executeMetaGPTProject, metaGPTStatus } from './N06MetaGPTBridge';
import { executeLettaMessage, executeLettaHistory, executeLettaAgentStatus } from './N06LettaBridge';
import { describeN06ExternalCapabilityFabric, resolveN06ExternalProvider } from './N06ExternalCapabilityFabric';

// Compatibility export retained for callers that still import the legacy tool directly.
export const legacyRequestSuggestionsCompatibility = requestSuggestions;

type LocalToolExecutionOptions = { toolCallId: string; messages: unknown[] };
type ExecutableTool = { execute?: (input: unknown, options: LocalToolExecutionOptions) => unknown | Promise<unknown> };

function requireToolContext(context?: N06Context): Nucleus06ToolContext {
  if (!context?.session || !context?.dataStream) throw new Error('N06_TOOL_CONTEXT_REQUIRED');
  return { session: context.session as Nucleus06ToolContext['session'], dataStream: context.dataStream as Nucleus06ToolContext['dataStream'] };
}
function objectInput(input: unknown): Record<string, unknown> { if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('N06_INPUT_MUST_BE_OBJECT'); return input as Record<string, unknown>; }
function toolOptions(): LocalToolExecutionOptions { return { toolCallId: crypto.randomUUID(), messages: [] }; }
async function executeTool(tool: ExecutableTool, args: unknown) { if (typeof tool.execute !== 'function') throw new Error('TOOL_NOT_EXECUTABLE'); return tool.execute(args, toolOptions()); }

async function executeNativeTool(input: unknown, context?: N06Context) {
  const value = objectInput(input); const tool = String(value.tool ?? ''); const args = value.arguments ?? value.args ?? {};
  if (tool === 'getWeather') return executeTool(getWeather as ExecutableTool, args);
  const tools = createNucleus06Tools(requireToolContext(context));
  if (tool !== 'createDocument' && tool !== 'updateDocument' && tool !== 'requestSuggestions') throw new Error(`UNKNOWN_TOOL:${tool}`);
  return executeTool(tools[tool] as ExecutableTool, args);
}
async function executePilot(input: unknown, context?: N06Context) {
  const value = objectInput(input); const prompt = typeof value.prompt === 'string' ? value.prompt.trim() : ''; if (!prompt) throw new Error('N06_AI_PILOT_PROMPT_REQUIRED');
  const requestedModel = typeof value.model === 'string' ? value.model : ''; const modelId = chatModels.some(model => model.id === requestedModel) ? requestedModel : 'chat-model';
  const result = await generateText({ model: myProvider.languageModel(modelId), system: typeof value.system === 'string' ? value.system : undefined, prompt });
  return { nucleus: 'N06', model: modelId, text: result.text, usage: result.usage, metadata: context?.metadata ?? {} };
}
async function executeSuperAGI(input: unknown, context?: N06Context) {
  const value = objectInput(input);
  const capability = typeof value.capability === 'string' ? value.capability.trim() : '';
  if (!capability) throw new Error('SUPERAGI_CAPABILITY_REQUIRED');
  const correlationId = typeof context?.metadata?.correlationId === 'string' ? context.metadata.correlationId : '';
  return executeSuperAGICapability(capability, value.input ?? value.payload ?? value, correlationId, fetch, context);
}
export function activateN06NativeCapabilities() {
  n06Processor
    .registerHandler('support.ai-pilot', executePilot)
    .registerHandler('support.tool-execution', executeNativeTool)
    .registerHandler('support.artifacts', async (input, context) => { const value = objectInput(input); const toolContext = requireToolContext(context); if (value.action === 'update') return executeTool(updateDocument(toolContext) as ExecutableTool, { id: String(value.id ?? ''), description: String(value.description ?? '') }); return executeTool(createDocument(toolContext) as ExecutableTool, { title: String(value.title ?? 'Untitled'), kind: value.kind }); })
    .registerHandler('support.documents', async (input, context) => { const value = objectInput(input); const toolContext = requireToolContext(context); if (value.action === 'update') return executeTool(updateDocument(toolContext) as ExecutableTool, { id: String(value.id ?? ''), description: String(value.description ?? '') }); return executeTool(createDocument(toolContext) as ExecutableTool, { title: String(value.title ?? 'Untitled'), kind: value.kind }); })
    .registerHandler('support.context', async (input, context) => ({ input, metadata: context?.metadata ?? {}, nucleus: 'N06' }))
    .registerHandler('support.streaming', async (input, context) => { if (context?.dataStream && typeof (context.dataStream as { write?: unknown }).write === 'function') (context.dataStream as { write: (value: unknown) => void }).write({ type: 'data-kind', data: 'n06-stream', transient: true }); return input; })
    .registerHandler('support.mesh', async (input) => ({ accepted: true, protocol: 'soul-mesh/1', nucleus: 'N06', payload: input })).registerHandler('superagi.agent.create', async (input, context) => executeSuperAGI({ capability: 'superagi.agent.create', input }, context)).registerHandler('superagi.agent.run', async (input, context) => executeSuperAGI({ capability: 'superagi.agent.run', input }, context)).registerHandler('superagi.agent.run-status', async (input, context) => executeSuperAGI({ capability: 'superagi.agent.run-status', input }, context)).registerHandler('superagi.agent.pause', async (input, context) => executeSuperAGI({ capability: 'superagi.agent.pause', input }, context)).registerHandler('superagi.agent.resume', async (input, context) => executeSuperAGI({ capability: 'superagi.agent.resume', input }, context)).registerHandler('superagi.agent.update', async (input, context) => executeSuperAGI({ capability: 'superagi.agent.update', input }, context))
    .registerHandler('metagpt.project.run', async (input, context) => executeMetaGPTProject(input, String(context?.metadata?.correlationId ?? ''), fetch, context))
    .registerHandler('metagpt.project.status', async () => metaGPTStatus())
    .registerHandler('letta.agent.message', async (input, context) => executeLettaMessage(input, String(context?.metadata?.correlationId ?? ''), fetch, context))
    .registerHandler('letta.agent.history', async (input, context) => executeLettaHistory(input, String(context?.metadata?.correlationId ?? ''), fetch, context))
    .registerHandler('letta.agent.status', async (input, context) => executeLettaAgentStatus(input, String(context?.metadata?.correlationId ?? ''), fetch, context))
    .registerHandler('external.capability.fabric.describe@1.0.0', async () => describeN06ExternalCapabilityFabric())
    .registerHandler('external.capability.resolve@1.0.0', async (input) => {
      const value = objectInput(input);
      const provider = String(value.provider ?? '').trim();
      if (!provider) throw new Error('N06_EXTERNAL_PROVIDER_REQUIRED');
      return { nucleus: 'N06', provider: resolveN06ExternalProvider(provider) };
    });
  // Preserve the recovered contract, only opt in on authenticated configuration.
  if (n06ContextRankConfigured() && Buffer.byteLength(process.env.SOUL_MESH_HMAC_SECRET ?? '', 'utf8') >= 32) {
    n06Processor.registerHandler('support.context.rank@1.0.0', async (input, context) => {
      const correlationId = context?.metadata?.correlationId;
      if (context?.metadata?.mesh !== true || typeof correlationId !== 'string' || !correlationId.trim()) throw new Error('N06_CONTEXT_RANK_AUTHENTICATED_MESH_CONTEXT_REQUIRED');
      return rankN06Context(input, correlationId);
    });
  }
  if (n06RavanaConfigured() && Buffer.byteLength(process.env.SOUL_MESH_HMAC_SECRET ?? '', 'utf8') >= 32) {
    n06Processor.registerHandler(RAVANA_INSPECT, async (input, context) => {
      const value=objectInput(input);
      if(Object.keys(value).length!==0)throw new Error('N06_LEARNING_INSPECTION_EMPTY_INPUT_REQUIRED');
      const correlationId=context?.metadata?.correlationId;
      if(context?.metadata?.mesh!==true||typeof correlationId!=='string'||!correlationId.trim())throw new Error('N06_LEARNING_INSPECTION_AUTHENTICATED_MESH_CONTEXT_REQUIRED');
      const result=await executeN06LearningAffinity({correlationId});
      // Use only actually observed steps, never the legacy list containing skipped capability names.
      return {nucleus:'N06',correlationId:result.correlationId,learningEffect:n06LearningEffect(result.steps),learningDurability:'NOT_ESTABLISHED',
        primitivesObserved:result.steps.filter(s=>s.status==='executed').map(s=>s.capability),
        steps:result.steps.map(s=>({nucleus:s.capability==='sara.capabilities'?'SARA':s.nucleus,capability:s.capability,status:s.status})),
        ravanaReflection:result.ravanaReflection,readOnly:true};
    });
  }
  return n06Processor;
}
activateN06NativeCapabilities();
