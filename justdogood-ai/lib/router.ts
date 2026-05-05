// lib/router.ts
// Intelligent AI model router — picks the right model for each query

export type ModelProvider = 'openai' | 'anthropic' | 'together';

export interface RouterDecision {
  provider: ModelProvider;
  model: string;
  reason: string;
  isFree: boolean;
}

// ── Keyword patterns ──────────────────────────────────────────────────────────

const CODING_PATTERNS = [
  /\b(code|coding|function|class|debug|error|bug|syntax|algorithm|implement|program|script|typescript|javascript|python|rust|go|java|sql|api|endpoint|component|refactor|unit test|regex)\b/i,
  /```/,
  /\bfix (the|my|this)\b/i,
  /\bhow (do|to) (write|create|build|make)\b/i,
];

const LONG_CONTEXT_PATTERNS = [
  /\b(summarize|summary|analyze|analysis|review|read|document|report|essay|article|paper|transcript|long|entire|full|whole|complete)\b/i,
  /\b(explain (the|this|all)|walk me through|break down|overview of)\b/i,
];

const SIMPLE_PATTERNS = [
  /^(hi|hello|hey|thanks|thank you|ok|okay|sure|yes|no|bye|goodbye)[.!?]?$/i,
  /\b(what is|who is|when did|where is|define|meaning of|spell|translate)\b/i,
  /\b(weather|time|date|news|simple|quick|short)\b/i,
];

// ── Intent detection ──────────────────────────────────────────────────────────

export type Intent = 'coding' | 'long_context' | 'simple' | 'general';

export function detectIntent(message: string, contextLength: number = 0): Intent {
  // Very long context → Anthropic (best at long docs)
  if (contextLength > 8000) return 'long_context';

  // Check coding signals
  if (CODING_PATTERNS.some(p => p.test(message))) return 'coding';

  // Check long-context signals
  if (LONG_CONTEXT_PATTERNS.some(p => p.test(message))) return 'long_context';

  // Simple / conversational
  if (SIMPLE_PATTERNS.some(p => p.test(message))) return 'simple';

  return 'general';
}

// ── Model selection ───────────────────────────────────────────────────────────

export function selectModel(
  intent: Intent,
  userTier: 'free' | 'pro' = 'free'
): RouterDecision {

  // Free tier always uses Together.ai (open-source LLM)
  if (userTier === 'free') {
    return {
      provider: 'together',
      model: 'meta-llama/Llama-3.1-8B-Instruct-Turbo',
      reason: `Free tier → Llama 3.1 8B (${intent})`,
      isFree: true,
    };
  }

  // Pro tier — route by intent
  switch (intent) {
    case 'coding':
      return {
        provider: 'openai',
        model: 'gpt-4o',
        reason: 'Coding task → OpenAI GPT-4o',
        isFree: false,
      };

    case 'long_context':
      return {
        provider: 'anthropic',
        model: 'claude-3-5-sonnet-20241022',
        reason: 'Long context → Anthropic Claude 3.5 Sonnet',
        isFree: false,
      };

    case 'simple':
      return {
        provider: 'openai',
        model: 'gpt-4o-mini',
        reason: 'Simple query → GPT-4o Mini (cost-efficient)',
        isFree: false,
      };

    default:
      return {
        provider: 'openai',
        model: 'gpt-4o-mini',
        reason: 'General query → GPT-4o Mini',
        isFree: false,
      };
  }
}

// ── Fallback chain ────────────────────────────────────────────────────────────

export function getFallbackModel(failed: ModelProvider): RouterDecision {
  if (failed !== 'together') {
    return {
      provider: 'together',
      model: 'meta-llama/Llama-3.1-8B-Instruct-Turbo',
      reason: 'Fallback → Together.ai Llama 3.1',
      isFree: true,
    };
  }
  // Last resort: different Together model
  return {
    provider: 'together',
    model: 'mistralai/Mistral-7B-Instruct-v0.3',
    reason: 'Last-resort fallback → Mistral 7B',
    isFree: true,
  };
}
