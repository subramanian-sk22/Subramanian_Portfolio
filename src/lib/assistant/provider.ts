import { ASSISTANT_IDENTITY } from "@/data/portfolio-kb";
import { detectLanguage } from "./language";
import { analyzeIntent } from "./intent";
import { retrieveKnowledge } from "./retrieval";
import { generateLocalResponse } from "./local-engine";
import { buildServerPrompt } from "./server-prompt";
import {
  filterVerifiedSources,
  parseIntent,
  type AssistantMode,
  type AssistantResponse,
  type HistoryMessage,
} from "./schema";
import { sanitizeAssistantOutput } from "./security";
import { buildSuggestions } from "./suggestions";

const MODEL_NAME_RE = /^[A-Za-z0-9._:/-]{2,80}$/;

export type AIProviderName = "gemini" | "openai";

export interface ServerAIConfig {
  mode: AssistantMode;
  provider: AIProviderName;
  apiKey: string;
  model: string;
  baseUrl: string;
  maxOutputTokens: number;
  timeoutMs: number;
  rateLimitPerMin: number;
  maxLlmCallsPerHour: number;
}

function clampInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(raw || "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function isSafeEndpointUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol === "https:") return true;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function getServerAIConfig(): ServerAIConfig {
  const rawMode = (process.env.AI_ASSISTANT_MODE || "hybrid").toLowerCase().trim();
  const mode: AssistantMode =
    rawMode === "local" || rawMode === "ai" || rawMode === "hybrid"
      ? rawMode
      : "hybrid";

  const rawProvider = (process.env.AI_PROVIDER || "gemini").toLowerCase().trim();
  const provider: AIProviderName = rawProvider === "openai" ? "openai" : "gemini";

  const apiKey =
    provider === "openai"
      ? (process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "").trim()
      : (process.env.AI_API_KEY || process.env.GEMINI_API_KEY || "").trim();

  const rawModel =
    (process.env.AI_MODEL || process.env.GEMINI_MODEL || "").trim() ||
    (provider === "openai" ? "gpt-4o-mini" : "gemini-2.5-flash");
  const model = MODEL_NAME_RE.test(rawModel)
    ? rawModel
    : provider === "openai"
      ? "gpt-4o-mini"
      : "gemini-2.5-flash";

  const rawBase = (process.env.AI_BASE_URL || "").trim();
  const defaultBase =
    provider === "openai"
      ? "https://api.openai.com/v1"
      : "https://generativelanguage.googleapis.com/v1beta";
  const baseUrl =
    rawBase && isSafeEndpointUrl(rawBase) ? rawBase.replace(/\/+$/, "") : defaultBase;

  return {
    mode,
    provider,
    apiKey,
    model,
    baseUrl,
    maxOutputTokens: clampInt(process.env.AI_MAX_OUTPUT_TOKENS, 700, 128, 1200),
    timeoutMs: clampInt(process.env.AI_REQUEST_TIMEOUT_MS, 12000, 2000, 25000),
    rateLimitPerMin: clampInt(process.env.AI_RATE_LIMIT_PER_MIN, 20, 4, 120),
    maxLlmCallsPerHour: clampInt(process.env.AI_MAX_LLM_CALLS_PER_HOUR, 120, 10, 2000),
  };
}

let budgetWindowStart = 0;
let budgetCount = 0;

function consumeLlmBudget(limitPerHour: number): boolean {
  const now = Date.now();
  if (now - budgetWindowStart >= 3600_000) {
    budgetWindowStart = now;
    budgetCount = 0;
  }
  if (budgetCount >= limitPerHour) return false;
  budgetCount += 1;
  return true;
}

export function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    const parsed = JSON.parse(unfenced);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const start = unfenced.indexOf("{");
    const end = unfenced.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        const sliced = JSON.parse(unfenced.slice(start, end + 1));
        if (sliced && typeof sliced === "object" && !Array.isArray(sliced)) {
          return sliced as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

function getKnownSecrets(config: ServerAIConfig): string[] {
  return [
    config.apiKey,
    process.env.GEMINI_API_KEY || "",
    process.env.OPENAI_API_KEY || "",
    process.env.AI_API_KEY || "",
    process.env.GITHUB_TOKEN || "",
    process.env.RESEND_API_KEY || "",
  ].filter((v) => v.length >= 8);
}

async function callGemini(
  config: ServerAIConfig,
  systemInstruction: string,
  history: HistoryMessage[],
  userPrompt: string,
  signal: AbortSignal,
): Promise<string | null> {
  const url = `${config.baseUrl}/models/${encodeURIComponent(config.model)}:generateContent`;
  const contents = [
    ...history.slice(-8).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content.slice(0, 900) }],
    })),
    { role: "user", parts: [{ text: userPrompt }] },
  ];

  const res = await fetch(url, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": config.apiKey,
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents,
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: config.maxOutputTokens,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  return typeof text === "string" && text.trim() ? text : null;
}

async function callOpenAICompatible(
  config: ServerAIConfig,
  systemInstruction: string,
  history: HistoryMessage[],
  userPrompt: string,
  signal: AbortSignal,
): Promise<string | null> {
  const url = `${config.baseUrl}/chat/completions`;
  const messages = [
    { role: "system", content: systemInstruction },
    ...history.slice(-8).map((m) => ({
      role: m.role,
      content: m.content.slice(0, 900),
    })),
    { role: "user", content: userPrompt },
  ];

  const res = await fetch(url, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: 0.2,
      max_tokens: config.maxOutputTokens,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  return typeof text === "string" && text.trim() ? text : null;
}

export function logAssistantEvent(entry: {
  mode: string;
  intent: string;
  language: string;
  status: number;
  latencyMs: number;
  fallbackUsed?: boolean;
}) {
  if (process.env.NODE_ENV === "test") return;
  // Privacy-conscious structured log: no visitor message, IP, or secrets
  console.info(
    JSON.stringify({
      service: "sk-personal-ai",
      ts: new Date().toISOString(),
      mode: entry.mode,
      intent: entry.intent,
      language: entry.language,
      status: entry.status,
      latencyMs: entry.latencyMs,
      ...(entry.fallbackUsed ? { fallbackUsed: true } : {}),
    }),
  );
}

export async function resolveAssistantReply(params: {
  question: string;
  history: HistoryMessage[];
  askedQuestions: string[];
  languagePreference: "auto" | "en" | "ta";
  reqSignal?: AbortSignal;
}): Promise<AssistantResponse> {
  const config = getServerAIConfig();
  const language = detectLanguage(params.question, params.languagePreference);
  const retrieval = retrieveKnowledge(
    params.question,
    params.history,
    params.askedQuestions,
    6,
  );
  const analysis = analyzeIntent(params.question, retrieval.context);

  // Layer 1: Security & relevance gate BEFORE any LLM call
  if (
    analysis.intent === "prompt_injection" ||
    analysis.intent === "off_topic" ||
    analysis.intent === "greeting"
  ) {
    return generateLocalResponse({
      question: params.question,
      history: params.history,
      askedQuestions: params.askedQuestions,
      languagePreference: params.languagePreference,
      modeLabel: config.mode === "local" ? "local" : "hybrid-local",
      forcedIntent: analysis.intent,
    });
  }

  // Layer 2: Explicit unavailable private-info / unverified-project gate
  if (analysis.intent === "unavailable") {
    return generateLocalResponse({
      question: params.question,
      history: params.history,
      askedQuestions: params.askedQuestions,
      languagePreference: params.languagePreference,
      modeLabel: config.mode === "local" ? "local" : "hybrid-local",
      forcedIntent: "unavailable",
    });
  }

  // Layer 3: Determine whether to invoke external LLM
  const shouldCallLLM =
    config.mode === "ai" ||
    (config.mode === "hybrid" &&
      (analysis.complexity === "complex" || language === "ta"));

  if (!shouldCallLLM) {
    return generateLocalResponse({
      question: params.question,
      history: params.history,
      askedQuestions: params.askedQuestions,
      languagePreference: params.languagePreference,
      modeLabel: config.mode === "local" ? "local" : "hybrid-local",
    });
  }

  // Missing API key -> automatic safe Local / Fallback mode
  if (!config.apiKey || !consumeLlmBudget(config.maxLlmCallsPerHour)) {
    return generateLocalResponse({
      question: params.question,
      history: params.history,
      askedQuestions: params.askedQuestions,
      languagePreference: params.languagePreference,
      modeLabel: "fallback",
      fallbackUsed: true,
    });
  }

  // Prepare bounded local fallback in case upstream fails or returns malformed output
  const localBaseline = generateLocalResponse({
    question: params.question,
    history: params.history,
    askedQuestions: params.askedQuestions,
    languagePreference: params.languagePreference,
    modeLabel: "fallback",
    fallbackUsed: true,
  });

  const prompt = buildServerPrompt({
    question: params.question,
    documents: retrieval.documents,
    activeEntity: analysis.entityId || retrieval.context.activeEntity,
    askedQuestions: retrieval.context.askedQuestions,
    language,
  });

  const timeoutSignal = AbortSignal.timeout(config.timeoutMs);
  const combinedSignal = params.reqSignal
    ? AbortSignal.any([timeoutSignal, params.reqSignal])
    : timeoutSignal;

  try {
    const rawOutput =
      config.provider === "openai"
        ? await callOpenAICompatible(
            config,
            prompt.systemInstruction,
            params.history,
            prompt.userPrompt,
            combinedSignal,
          )
        : await callGemini(
            config,
            prompt.systemInstruction,
            params.history,
            prompt.userPrompt,
            combinedSignal,
          );

    if (!rawOutput) return localBaseline;

    const jsonObj = extractJsonObject(rawOutput);
    const trimmedRaw = rawOutput.trim();
    const looksLikeBrokenJson =
      !jsonObj && (trimmedRaw.startsWith("{") || trimmedRaw.startsWith("[") || trimmedRaw.startsWith("```"));
    const candidateAnswer =
      typeof jsonObj?.answer === "string" && jsonObj.answer.trim()
        ? jsonObj.answer
        : !looksLikeBrokenJson && !jsonObj && trimmedRaw
          ? trimmedRaw
          : null;

    if (!candidateAnswer) return localBaseline;

    const secrets = getKnownSecrets(config);
    const safeAnswer = sanitizeAssistantOutput(
      candidateAnswer,
      secrets,
      ASSISTANT_IDENTITY.unavailableReply[language],
    );

    const intent = parseIntent(jsonObj?.intent, analysis.intent);
    const isRelevant =
      typeof jsonObj?.isRelevant === "boolean"
        ? jsonObj.isRelevant
        : intent !== "off_topic" && intent !== "prompt_injection";

    const sources = filterVerifiedSources(
      jsonObj?.sources,
      localBaseline.sources,
    );

    const suggestions = buildSuggestions({
      aiSuggestions: jsonObj?.suggestions,
      intent,
      entityId: analysis.entityId || retrieval.context.activeEntity,
      currentQuestion: params.question,
      answerText: safeAnswer.text,
      askedQuestions: retrieval.context.askedQuestions,
      language,
    });

    return {
      answer: safeAnswer.text,
      intent,
      isRelevant,
      suggestions,
      sources,
      meta: {
        mode: config.mode === "ai" ? "ai" : "hybrid-ai",
        language,
        ...(analysis.entityId || retrieval.context.activeEntity
          ? { entity: analysis.entityId || retrieval.context.activeEntity }
          : {}),
        ...(safeAnswer.redacted ? { fallbackUsed: true } : {}),
      },
    };
  } catch {
    return localBaseline;
  }
}
