import { NextRequest } from "next/server";
import {
  getAllowedOrigin,
  isRequestOriginAllowed,
  limited,
  readJsonBody,
} from "@/lib/guard";
import { ASSISTANT_IDENTITY } from "@/data/portfolio-kb";
import { generateLocalResponse } from "@/lib/assistant/local-engine";
import {
  getServerAIConfig,
  logAssistantEvent,
  resolveAssistantReply,
} from "@/lib/assistant/provider";
import {
  assistantResponseSchema,
  chatRequestSchema,
  type AssistantResponse,
  type StreamEvent,
} from "@/lib/assistant/schema";
import { sanitizeUserText } from "@/lib/assistant/security";
import { buildSuggestions } from "@/lib/assistant/suggestions";

function corsHeaders(req: NextRequest): HeadersInit {
  const allowedOrigin = getAllowedOrigin(req);
  const headers: Record<string, string> = {
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  };
  if (allowedOrigin) {
    headers["Access-Control-Allow-Origin"] = allowedOrigin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Accept";
    headers["Access-Control-Max-Age"] = "600";
  }
  return headers;
}

function jsonReply(
  req: NextRequest,
  body: AssistantResponse | { error: string },
  status = 200,
) {
  return Response.json(body, {
    status,
    headers: {
      ...corsHeaders(req),
      ...("meta" in body && body.meta?.mode ? { "X-Mode": body.meta.mode } : {}),
    },
  });
}

function ensureValidResponse(
  candidate: AssistantResponse,
  question: string,
  askedQuestions: string[],
): AssistantResponse {
  const parsed = assistantResponseSchema.safeParse(candidate);
  if (parsed.success) return parsed.data;
  const lang = candidate.meta?.language || "en";
  return {
    answer:
      typeof candidate.answer === "string" && candidate.answer.trim()
        ? candidate.answer.trim().slice(0, 3200)
        : ASSISTANT_IDENTITY.unavailableReply[lang],
    intent: candidate.intent || "error",
    isRelevant: Boolean(candidate.isRelevant),
    suggestions: buildSuggestions({
      aiSuggestions: candidate.suggestions,
      intent: candidate.intent || "error",
      currentQuestion: question,
      answerText: candidate.answer || "",
      askedQuestions,
      language: lang,
    }),
    sources: Array.isArray(candidate.sources) ? candidate.sources.slice(0, 4) : [],
    meta: candidate.meta || { mode: "fallback", language: lang, fallbackUsed: true },
  };
}

export async function OPTIONS(req: NextRequest) {
  if (!isRequestOriginAllowed(req)) {
    return new Response(null, { status: 403, headers: corsHeaders(req) });
  }
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  if (!isRequestOriginAllowed(req)) {
    return jsonReply(req, { error: "Origin not allowed." }, 403);
  }

  const config = getServerAIConfig();
  if (limited(req, config.rateLimitPerMin, 60_000, "chat")) {
    const rateResponse = generateLocalResponse({
      question: "rate limit",
      forcedIntent: "rate_limited",
      modeLabel: "fallback",
      fallbackUsed: true,
    });
    rateResponse.answer =
      "You're sending questions a little too quickly. Please wait a moment and try again.";
    rateResponse.isRelevant = true;
    logAssistantEvent({
      mode: "rate-limited",
      intent: "rate_limited",
      language: "en",
      status: 429,
      latencyMs: Date.now() - startedAt,
    });
    return jsonReply(req, rateResponse, 429);
  }

  const rawBody = await readJsonBody(req, 16_384);
  const parsed = chatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonReply(
      req,
      { error: "Please provide a valid question between 1 and 500 characters." },
      400,
    );
  }

  const question = sanitizeUserText(parsed.data.question, 500);
  if (!question) {
    return jsonReply(
      req,
      { error: "Please provide a valid non-empty question." },
      400,
    );
  }

  const history = parsed.data.history
    .map((m) => ({
      role: m.role,
      content: sanitizeUserText(m.content, 1000),
      ...(m.entity ? { entity: sanitizeUserText(m.entity, 80) } : {}),
    }))
    .filter((m) => m.content.length > 0);

  const askedQuestions = parsed.data.askedQuestions
    .map((q) => sanitizeUserText(q, 500))
    .filter(Boolean);

  const accept = (req.headers.get("accept") || "").toLowerCase();
  const wantsStream =
    parsed.data.stream !== false && !accept.includes("application/json");

  let result: AssistantResponse;
  try {
    result = await resolveAssistantReply({
      question,
      history,
      askedQuestions,
      languagePreference: parsed.data.language,
      reqSignal: req.signal,
    });
  } catch {
    result = generateLocalResponse({
      question,
      history,
      askedQuestions,
      languagePreference: parsed.data.language,
      modeLabel: "fallback",
      fallbackUsed: true,
    });
  }

  const validated = ensureValidResponse(result, question, askedQuestions);
  const modeLabel = validated.meta?.mode || "hybrid-local";
  const langLabel = validated.meta?.language || "en";

  logAssistantEvent({
    mode: modeLabel,
    intent: validated.intent,
    language: langLabel,
    status: 200,
    latencyMs: Date.now() - startedAt,
    fallbackUsed: validated.meta?.fallbackUsed,
  });

  if (!wantsStream) {
    return jsonReply(req, validated, 200);
  }

  const encoder = new TextEncoder();
  const chunks = validated.answer.match(/\S+\s*/g) || [validated.answer];
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: StreamEvent) => {
        if (cancelled) return;
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };

      sendEvent({
        type: "meta",
        mode: modeLabel,
        intent: validated.intent,
        language: langLabel,
      });

      const batchSize = chunks.length > 60 ? 5 : 3;
      for (let i = 0; i < chunks.length; i += batchSize) {
        if (cancelled || req.signal.aborted) break;
        sendEvent({
          type: "delta",
          text: chunks.slice(i, i + batchSize).join(""),
        });
        if (i + batchSize < chunks.length) {
          await new Promise<void>((resolve) => {
            timer = setTimeout(resolve, 16);
          });
        }
      }

      if (!cancelled) {
        sendEvent({ type: "done", response: validated });
        controller.close();
      }
    },
    cancel() {
      cancelled = true;
      if (timer) clearTimeout(timer);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      ...corsHeaders(req),
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "X-Accel-Buffering": "no",
      "X-Mode": modeLabel,
    },
  });
}
