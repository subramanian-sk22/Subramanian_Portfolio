import {
  KNOWLEDGE_DOCUMENTS,
  PROJECT_ALIASES,
  PORTFOLIO_DATA,
  type KnowledgeDocument,
} from "@/data/portfolio-kb";
import type { HistoryMessage } from "./schema";

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "do",
  "does",
  "did",
  "has",
  "have",
  "had",
  "what",
  "which",
  "who",
  "whom",
  "where",
  "when",
  "why",
  "how",
  "can",
  "could",
  "would",
  "should",
  "will",
  "about",
  "tell",
  "me",
  "give",
  "show",
  "list",
  "please",
  "of",
  "to",
  "in",
  "on",
  "at",
  "for",
  "with",
  "by",
  "from",
  "and",
  "or",
  "his",
  "he",
  "him",
  "subramanian",
  "subramaniank",
  "k",
  "it",
  "its",
  "this",
  "that",
  "these",
  "those",
  "they",
  "them",
  "their",
  "there",
  "use",
  "used",
  "using",
  "find",
  "built",
  "build",
  "made",
  "developed",
  "make",
  "any",
  "some",
  "more",
]);

export function tokenize(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9\u0B80-\u0BFF_+#.-]+/g, " ")
    .trim();
  if (!normalized) return [];
  return normalized
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export function compactKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const PRONOUN_FOLLOWUP_RE =
  /\b(it|its|it's|that|this|they|them|their|there|the project|that project|this project|that framework|that app|the repo|same one|above)\b|(அது|அதை|அதன்|அந்த|இதை|எங்கே|இதில்|அதில்)/i;

const GENERIC_FOLLOWUP_RE =
  /^(what|which|how|is|are|where|can|does|tell me|more)\b.{0,48}\b(tech|technolog|stack|language|framework|open[\s-]?source|github|repo|link|find|where|feature|problem|solution|challenge|result|future|demo|architecture|work|detail|cost|free)\b/i;

export function findEntityInText(text: string): string | undefined {
  const lower = text.toLowerCase();
  const compact = compactKey(text);

  // Check explicit project names and aliases (prefer longest match)
  let bestMatch: { id: string; score: number } | undefined;

  for (const project of PORTFOLIO_DATA.projects) {
    const aliases = [
      project.name.toLowerCase(),
      project.id.toLowerCase(),
      ...(PROJECT_ALIASES[project.id] || []),
    ];
    for (const alias of aliases) {
      if (!alias) continue;
      const aliasCompact = compactKey(alias);
      if (alias.includes(" ")) {
        if (lower.includes(alias)) {
          const score = alias.length + 10;
          if (!bestMatch || score > bestMatch.score) {
            bestMatch = { id: project.id, score };
          }
        }
      } else if (alias.length >= 3) {
        const re = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
        if (re.test(lower) || (aliasCompact.length >= 5 && compact.includes(aliasCompact))) {
          // Avoid "canvas" matching unrelated words? Handled via word boundary or compact >=5
          const score = alias.length + (re.test(lower) ? 6 : 2);
          if (!bestMatch || score > bestMatch.score) {
            bestMatch = { id: project.id, score };
          }
        }
      }
    }
  }

  if (bestMatch) return bestMatch.id;

  // Check verified extra GitHub repo names
  for (const repo of PORTFOLIO_DATA.githubSnapshot.repos) {
    const nameLower = repo.name.toLowerCase();
    const nameCompact = compactKey(repo.name);
    if (
      lower.includes(nameLower) ||
      (nameCompact.length >= 6 && compact.includes(nameCompact))
    ) {
      const linked = PORTFOLIO_DATA.projects.find((p) =>
        p.repo?.toLowerCase().endsWith(`/${nameLower}`),
      );
      return linked?.id || `repo-${nameLower}`;
    }
  }

  return undefined;
}

export interface ConversationContext {
  activeEntity?: string;
  usesPronounReference: boolean;
  lastAssistantTopic?: string;
  askedQuestions: string[];
}

export function resolveContext(
  question: string,
  history: HistoryMessage[] = [],
  extraAsked: string[] = [],
): ConversationContext {
  const directEntity = findEntityInText(question);
  const usesPronounReference =
    !directEntity &&
    (PRONOUN_FOLLOWUP_RE.test(question) || GENERIC_FOLLOWUP_RE.test(question));

  let activeEntity = directEntity;
  let lastAssistantTopic: string | undefined;

  if (!activeEntity && history.length > 0) {
    for (let i = history.length - 1; i >= 0; i--) {
      const msg = history[i];
      if (msg.entity) {
        activeEntity = msg.entity;
        break;
      }
      const found = findEntityInText(msg.content);
      if (found) {
        activeEntity = found;
        break;
      }
    }
  }

  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === "assistant") {
      lastAssistantTopic = history[i].content.slice(0, 240);
      break;
    }
  }

  const askedSet = new Set<string>();
  const askedQuestions: string[] = [];
  for (const msg of history) {
    if (msg.role === "user") {
      const trimmed = msg.content.trim();
      if (trimmed && !askedSet.has(trimmed.toLowerCase())) {
        askedSet.add(trimmed.toLowerCase());
        askedQuestions.push(trimmed);
      }
    }
  }
  for (const q of extraAsked) {
    const trimmed = q.trim();
    if (trimmed && !askedSet.has(trimmed.toLowerCase())) {
      askedSet.add(trimmed.toLowerCase());
      askedQuestions.push(trimmed);
    }
  }

  return {
    activeEntity,
    usesPronounReference,
    lastAssistantTopic,
    askedQuestions,
  };
}

export interface RetrievalResult {
  documents: KnowledgeDocument[];
  context: ConversationContext;
}

export function retrieveKnowledge(
  question: string,
  history: HistoryMessage[] = [],
  extraAsked: string[] = [],
  limit = 6,
): RetrievalResult {
  const context = resolveContext(question, history, extraAsked);
  const queryLower = question.toLowerCase();
  const queryTokens = tokenize(question);
  const compactQuery = compactKey(question);

  const scored = KNOWLEDGE_DOCUMENTS.map((doc) => {
    let score = 0;

    if (context.activeEntity && doc.entityId === context.activeEntity) {
      score += 14;
    }

    const titleLower = doc.title.toLowerCase();
    const contentLower = doc.content.toLowerCase();

    if (titleLower.length >= 4 && queryLower.includes(titleLower)) {
      score += 8;
    }

    for (const kw of doc.keywords) {
      if (!kw) continue;
      if (kw.includes(" ") && queryLower.includes(kw)) {
        score += 5;
      } else if (kw.length >= 3 && queryLower.includes(kw)) {
        score += 3;
      } else if (
        kw.length >= 5 &&
        compactQuery.includes(compactKey(kw))
      ) {
        score += 2.5;
      }
    }

    for (const token of queryTokens) {
      if (titleLower.includes(token)) score += 2.5;
      if (doc.keywords.some((k) => k.includes(token))) score += 2;
      if (contentLower.includes(token)) score += 1;
    }

    // Boost profile summary slightly for general intro queries
    if (doc.id === "profile-summary" && /\b(who|about|introduce|subramanian)\b/i.test(queryLower)) {
      score += 4;
    }

    return { doc, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const top = scored.filter((item) => item.score > 0).slice(0, limit);
  if (top.length === 0) {
    // Always supply core profile/projects overview docs for fallback context
    const defaults = KNOWLEDGE_DOCUMENTS.filter((d) =>
      ["profile-summary", "github-overview", "career-goals", "contact-info"].includes(d.id),
    ).slice(0, limit);
    return { documents: defaults, context };
  }

  return { documents: top.map((item) => item.doc), context };
}
