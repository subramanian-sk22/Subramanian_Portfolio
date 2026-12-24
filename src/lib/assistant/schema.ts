import { z } from "zod";
import { VERIFIED_HREF_SET } from "@/data/portfolio-kb";

export const ASSISTANT_MODES = ["local", "ai", "hybrid"] as const;
export type AssistantMode = (typeof ASSISTANT_MODES)[number];

export const CHAT_INTENTS = [
  "greeting",
  "introduction",
  "technical_skills",
  "ai_ml",
  "projects_overview",
  "project_detail",
  "frameworks",
  "open_source",
  "github",
  "experience",
  "education",
  "certifications",
  "research",
  "awards",
  "career_goals",
  "contact",
  "navigation",
  "interests",
  "concept_explanation",
  "off_topic",
  "prompt_injection",
  "unavailable",
  "rate_limited",
  "error",
] as const;

export type ChatIntent = (typeof CHAT_INTENTS)[number];

export const responseSourceSchema = z.object({
  label: z.string().trim().min(1).max(80),
  href: z.string().trim().min(1).max(500),
  type: z.enum(["internal", "external"]),
});

export type ResponseSource = z.infer<typeof responseSourceSchema>;

export const assistantMetaSchema = z.object({
  mode: z.enum([
    "local",
    "ai",
    "hybrid-local",
    "hybrid-ai",
    "fallback",
  ]),
  language: z.enum(["en", "ta"]),
  entity: z.string().max(80).optional(),
  fallbackUsed: z.boolean().optional(),
});

export type AssistantMeta = z.infer<typeof assistantMetaSchema>;

export const assistantResponseSchema = z.object({
  answer: z.string().trim().min(1).max(3200),
  intent: z.enum(CHAT_INTENTS),
  isRelevant: z.boolean(),
  suggestions: z.array(z.string().trim().min(3).max(95)).length(4),
  sources: z.array(responseSourceSchema).max(6),
  meta: assistantMetaSchema.optional(),
});

export type AssistantResponse = z.infer<typeof assistantResponseSchema>;

export const historyMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(1200),
  entity: z.string().max(80).optional(),
});

export type HistoryMessage = z.infer<typeof historyMessageSchema>;

export const chatRequestSchema = z.object({
  question: z.string().trim().min(1).max(500),
  history: z.array(historyMessageSchema).max(12).optional().default([]),
  askedQuestions: z
    .array(z.string().trim().min(1).max(500))
    .max(30)
    .optional()
    .default([]),
  stream: z.boolean().optional().default(true),
  language: z.enum(["auto", "en", "ta"]).optional().default("auto"),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const streamEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("meta"),
    mode: assistantMetaSchema.shape.mode,
    intent: z.enum(CHAT_INTENTS),
    language: z.enum(["en", "ta"]),
  }),
  z.object({
    type: z.literal("delta"),
    text: z.string(),
  }),
  z.object({
    type: z.literal("done"),
    response: assistantResponseSchema,
  }),
  z.object({
    type: z.literal("error"),
    message: z.string().max(300),
    response: assistantResponseSchema.optional(),
  }),
]);

export type StreamEvent = z.infer<typeof streamEventSchema>;

export function isVerifiedHref(href: string): boolean {
  return VERIFIED_HREF_SET.has(href);
}

export function filterVerifiedSources(
  sources: unknown,
  fallbackSources: ResponseSource[] = [],
): ResponseSource[] {
  const result: ResponseSource[] = [];
  const seen = new Set<string>();

  const candidates = Array.isArray(sources) ? sources : [];
  for (const item of candidates) {
    const parsed = responseSourceSchema.safeParse(item);
    if (!parsed.success) continue;
    const { href, label, type } = parsed.data;
    if (!isVerifiedHref(href) || seen.has(href)) continue;
    seen.add(href);
    result.push({
      label,
      href,
      type: href.startsWith("/") ? "internal" : type,
    });
    if (result.length >= 4) break;
  }

  if (result.length === 0) {
    for (const src of fallbackSources) {
      if (!isVerifiedHref(src.href) || seen.has(src.href)) continue;
      seen.add(src.href);
      result.push(src);
      if (result.length >= 4) break;
    }
  }

  return result;
}

export function parseIntent(raw: unknown, fallback: ChatIntent): ChatIntent {
  if (typeof raw === "string") {
    const matched = CHAT_INTENTS.find((intent) => intent === raw.trim());
    if (matched) return matched;
  }
  return fallback;
}
