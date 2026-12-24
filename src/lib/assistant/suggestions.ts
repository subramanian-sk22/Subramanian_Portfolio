import { ASSISTANT_IDENTITY } from "@/data/portfolio-kb";
import { sanitizeSuggestionText } from "./security";
import type { AssistantLanguage } from "./language";
import type { ChatIntent } from "./schema";

const SUGGESTION_STOP = new Set([
  "what",
  "are",
  "is",
  "his",
  "the",
  "about",
  "tell",
  "me",
  "can",
  "you",
  "show",
  "does",
  "has",
  "he",
  "subramanian",
  "for",
  "and",
  "in",
  "of",
  "to",
  "with",
  "on",
  "a",
  "an",
  "my",
  "explore",
  "view",
  "know",
  "more",
]);

function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0B80-\u0BFF\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenSet(text: string): Set<string> {
  return new Set(
    normalizeKey(text)
      .split(" ")
      .filter((t) => t.length >= 2 && !SUGGESTION_STOP.has(t)),
  );
}

function isTooSimilar(a: string, b: string): boolean {
  const na = normalizeKey(a);
  const nb = normalizeKey(b);
  if (!na || !nb) return true;
  if (na === nb) return true;
  if (na.length > 10 && nb.length > 10 && (na.includes(nb) || nb.includes(na))) {
    return true;
  }
  const sa = tokenSet(a);
  const sb = tokenSet(b);
  if (sa.size === 0 || sb.size === 0) return false;
  let shared = 0;
  for (const t of sa) if (sb.has(t)) shared++;
  const union = sa.size + sb.size - shared;
  return union > 0 && shared / union >= 0.72;
}

const EN_PROJECT_SUGGESTIONS: Record<string, string[]> = {
  "skflow-dsml": [
    "What technologies does SKFlow DSML use?",
    "Is SKFlow DSML open source?",
    "What benchmark results did SKFlow achieve?",
    "Where can I find SKFlow DSML on GitHub?",
    "How does SKFlow prevent data leakage?",
    "Compare SKFlow DSML and SK Canvas ZK Studios",
  ],
  "sk-canvas-zk-studios": [
    "What technologies does SK Canvas ZK Studios use?",
    "Is SK Canvas ZK Studios open source?",
    "How does SK Canvas generate Flutter Dart code?",
    "Where can I find SK Canvas on GitHub?",
    "What Flutter projects has he built?",
  ],
  fuelwatch: [
    "What technologies does FuelWatch use?",
    "How does FuelWatch find nearby stations?",
    "Is FuelWatch listed as open source?",
    "What other Flutter apps has he built?",
    "Compare FuelWatch and FocusOS",
  ],
  focusos: [
    "What technologies does FocusOS use?",
    "How does FocusOS generate AI insights?",
    "What other AI projects has he built?",
    "What are his Python and Firebase skills?",
    "Tell me about his MILO voice assistant",
  ],
  milo: [
    "How does the MILO Android app handle privacy?",
    "What technologies does MILO use?",
    "Does MILO support Tamil voice input?",
    "What are his other AI and mobile projects?",
    "Explain his Android SDK experience",
  ],
  "katlogic-ai": [
    "Where did he build KATLOGIC AI?",
    "What technologies does KATLOGIC AI use?",
    "Tell me about his internship at Slash Mark",
    "What other Flutter chat or AI apps has he built?",
  ],
  "video-automation": [
    "What is the proposed stack for video automation?",
    "Is the video editing platform completed or research?",
    "What other research areas is he exploring?",
    "Tell me about his AI and ML projects",
  ],
  hushh: [
    "What did he accomplish at Hushh Technologies?",
    "What technologies does Hushh Tech Website use?",
    "Where can I find the Hushh repository?",
    "Tell me about his other internships",
  ],
};

const EN_INTENT_SUGGESTIONS: Record<ChatIntent, string[]> = {
  greeting: [...ASSISTANT_IDENTITY.initialSuggestions.en],
  introduction: [
    "What are his technical skills?",
    "What are his AI and ML projects?",
    "What are his research interests?",
    "What open-source libraries has he developed?",
    "Tell me about his internship experience",
    "What certifications has he earned?",
  ],
  technical_skills: [
    "What are his AI, ML and Python skills?",
    "What Flutter projects has he built?",
    "What is his React and TypeScript experience?",
    "What cloud computing certifications does he hold?",
    "Explore his GitHub repositories",
    "What backend technologies does he use?",
  ],
  ai_ml: [
    "What is SKFlow DSML?",
    "Explain how FocusOS uses AI",
    "What are his research interests in RAG and agents?",
    "What AI certifications has he earned?",
    "Tell me about the MILO Android assistant",
  ],
  projects_overview: [
    "What is SKFlow DSML?",
    "Tell me about SK Canvas ZK Studios",
    "Explain how FuelWatch works",
    "What is FocusOS?",
    "Tell me about the MILO Android app",
    "Explain his video editing research project",
  ],
  project_detail: [
    "What technologies does it use?",
    "Is it open source?",
    "Where can I find it?",
    "Show me his other AI projects",
    "What are his technical skills?",
  ],
  frameworks: [
    "What benchmark results did SKFlow achieve?",
    "How does SK Canvas generate Flutter code?",
    "Where can I find his open-source repos?",
    "What are his Python and Dart skills?",
  ],
  open_source: [
    "What is SKFlow DSML?",
    "Tell me about SK Canvas ZK Studios",
    "What did he contribute at Hushh Technologies?",
    "Which repositories are on his GitHub?",
    "What are his technical skills?",
  ],
  github: [
    "What open-source libraries has he developed?",
    "What is SKFlow DSML?",
    "Tell me about SK Canvas ZK Studios",
    "What is his Hushh Tech contribution?",
    "What languages appear most on his GitHub?",
  ],
  experience: [
    "What did he do at Hushh Technologies?",
    "Tell me about his Codebinde ML internship",
    "What did he study at IIT Hyderabad?",
    "What did he build at Slash Mark?",
    "Why should I hire him?",
  ],
  education: [
    "What coursework has he completed?",
    "What certifications has he earned?",
    "Tell me about his internship experience",
    "What awards has he won?",
    "What are his career objectives?",
  ],
  certifications: [
    "Which Oracle certifications does he hold?",
    "Tell me about his SAP certifications",
    "What training is currently in progress?",
    "Is AWS AI Practitioner a certification or course?",
    "What awards has he won?",
  ],
  research: [
    "Tell me about his video editing research project",
    "How is he exploring AI agents and RAG?",
    "Is he experimenting with local LLMs?",
    "What are his AI and ML projects?",
    "What are his cloud and MLOps interests?",
  ],
  awards: [
    "Tell me about his AI and ML projects",
    "What certifications has he earned?",
    "Tell me about his internship experience",
    "Why should I hire him?",
  ],
  career_goals: [
    "What are his technical skills?",
    "Tell me about his internship experience",
    "What certifications has he earned?",
    "How can I contact Subramanian?",
    "Where can I view his resume?",
  ],
  contact: [
    "Where can I download his resume?",
    "What is his GitHub profile?",
    "What roles is he open to?",
    "Tell me about his internship experience",
  ],
  navigation: [
    "Show me his AI and ML projects",
    "What certifications has he earned?",
    "Tell me about his internship experience",
    "How can I contact Subramanian?",
  ],
  interests: [
    "What are his research interests?",
    "Tell me about his video editing research project",
    "What are his career objectives?",
    "How can I contact Subramanian?",
  ],
  concept_explanation: [
    "Which of his projects use this technology?",
    "What are his AI and ML skills?",
    "What is SKFlow DSML?",
    "What are his research interests?",
  ],
  off_topic: [
    "Who is Subramanian K?",
    "What are his technical skills?",
    "What are his AI and ML projects?",
    "How can I contact Subramanian?",
  ],
  prompt_injection: [
    "Who is Subramanian K?",
    "What are his technical skills?",
    "What open-source libraries has he developed?",
    "How can I contact Subramanian?",
  ],
  unavailable: [
    "Who is Subramanian K?",
    "What are his verified projects?",
    "What certifications has he earned?",
    "How can I contact Subramanian?",
  ],
  rate_limited: [
    "Who is Subramanian K?",
    "What are his technical skills?",
    "Show me his AI and ML projects",
    "How can I contact Subramanian?",
  ],
  error: [
    "Who is Subramanian K?",
    "What are his technical skills?",
    "Show me his AI and ML projects",
    "How can I contact Subramanian?",
  ],
};

const EN_GLOBAL_FALLBACKS = [
  "Who is Subramanian K?",
  "What are his technical skills?",
  "What are his AI and ML projects?",
  "What open-source libraries has he developed?",
  "What is SKFlow DSML?",
  "Tell me about SK Canvas ZK Studios",
  "Explain how FuelWatch works",
  "What is FocusOS?",
  "Tell me about the MILO Android app",
  "What are his research interests?",
  "Tell me about his internship experience",
  "What certifications has he earned?",
  "What is his education background?",
  "What awards has he won?",
  "What are his career objectives?",
  "How can I contact Subramanian?",
];

const TA_INTENT_SUGGESTIONS: Partial<Record<ChatIntent, string[]>> = {
  introduction: [
    "அவரது தொழில்நுட்பத் திறன்கள் என்ன?",
    "அவரது AI மற்றும் ML திட்டங்கள் என்ன?",
    "அவரது ஆராய்ச்சி ஆர்வங்கள் என்ன?",
    "அவர் உருவாக்கிய ஓப்பன் சோர்ஸ் நூலகங்கள் என்ன?",
  ],
  technical_skills: [
    "அவரது AI மற்றும் Python திறன்கள் என்ன?",
    "அவர் உருவாக்கிய Flutter திட்டங்கள் என்ன?",
    "அவரது React அனுபவம் பற்றிச் சொல்லுங்கள்",
    "அவரது கிளவுட் சான்றிதழ்கள் என்ன?",
  ],
  projects_overview: [
    "SKFlow DSML என்றால் என்ன?",
    "SK Canvas ZK Studios பற்றிச் சொல்லுங்கள்",
    "FuelWatch எப்படி வேலை செய்கிறது?",
    "FocusOS என்றால் என்ன?",
  ],
  off_topic: [...ASSISTANT_IDENTITY.initialSuggestions.ta],
  prompt_injection: [...ASSISTANT_IDENTITY.initialSuggestions.ta],
  unavailable: [...ASSISTANT_IDENTITY.initialSuggestions.ta],
};

const TA_GLOBAL_FALLBACKS = [
  "சுப்பிரமணியன் கே யார்?",
  "அவரது தொழில்நுட்பத் திறன்கள் என்ன?",
  "அவரது AI மற்றும் ML திட்டங்கள் என்ன?",
  "அவரது இண்டர்ன்ஷிப் அனுபவம் என்ன?",
  "அவரது சான்றிதழ்கள் என்ன?",
  "அவரது கல்வித் தகுதி என்ன?",
  "அவரது ஆராய்ச்சி ஆர்வங்கள் என்ன?",
  "அவரை எவ்வாறு தொடர்பு கொள்ளலாம்?",
  "SKFlow DSML என்றால் என்ன?",
  "FuelWatch எப்படி வேலை செய்கிறது?",
  "அவரது கிட்ஹப் கணக்கு என்ன?",
  "அவரது பணி இலக்குகள் என்ன?",
];

function extractTopicSuggestions(
  answerText: string,
  language: AssistantLanguage,
): string[] {
  if (language === "ta") return [];
  const lower = answerText.toLowerCase();
  const hints: string[] = [];

  if (lower.includes("python") && lower.includes("flutter")) {
    hints.push("Compare his Python and Flutter projects");
  }
  if (lower.includes("skflow")) {
    hints.push("What benchmark results did SKFlow achieve?");
  }
  if (lower.includes("sk canvas")) {
    hints.push("How does SK Canvas generate Flutter code?");
  }
  if (lower.includes("oracle")) {
    hints.push("What SAP certifications does he hold?");
  }
  if (lower.includes("sap")) {
    hints.push("Which Oracle certifications does he hold?");
  }
  if (lower.includes("hushh")) {
    hints.push("What did he do at Codebinde Technologies?");
  }
  if (lower.includes("rag") || lower.includes("agent")) {
    hints.push("Tell me about his video editing research project");
  }
  if (lower.includes("cloud") || lower.includes("aws") || lower.includes("azure")) {
    hints.push("What cloud computing certifications does he hold?");
  }
  if (lower.includes("react") || lower.includes("typescript")) {
    hints.push("What did he build at Hushh Technologies?");
  }

  return hints;
}

export interface SuggestionOptions {
  aiSuggestions?: unknown;
  intent: ChatIntent;
  entityId?: string;
  currentQuestion: string;
  answerText: string;
  askedQuestions?: string[];
  language?: AssistantLanguage;
}

export function buildSuggestions({
  aiSuggestions,
  intent,
  entityId,
  currentQuestion,
  answerText,
  askedQuestions = [],
  language = "en",
}: SuggestionOptions): [string, string, string, string] {
  const excluded = [currentQuestion, ...askedQuestions]
    .map((q) => q.trim())
    .filter(Boolean);

  const selected: string[] = [];

  const tryAdd = (raw: unknown) => {
    if (selected.length >= 4) return;
    const clean = sanitizeSuggestionText(raw);
    if (!clean) return;
    if (excluded.some((prev) => isTooSimilar(clean, prev))) return;
    if (selected.some((existing) => isTooSimilar(clean, existing))) return;
    selected.push(clean);
  };

  // 1. Valid dynamic AI-generated suggestions first
  if (Array.isArray(aiSuggestions)) {
    for (const candidate of aiSuggestions) {
      tryAdd(candidate);
    }
  }

  // 2. Entity-specific suggestions (for project deep-dives)
  if (language === "en" && entityId && EN_PROJECT_SUGGESTIONS[entityId]) {
    for (const s of EN_PROJECT_SUGGESTIONS[entityId]) tryAdd(s);
  }

  // 3. Intent-specific suggestions
  const intentPool =
    language === "ta"
      ? TA_INTENT_SUGGESTIONS[intent] || TA_GLOBAL_FALLBACKS
      : EN_INTENT_SUGGESTIONS[intent] || EN_GLOBAL_FALLBACKS;
  for (const s of intentPool) tryAdd(s);

  // 4. Contextual topic hints extracted from the generated answer
  for (const s of extractTopicSuggestions(answerText, language)) tryAdd(s);

  // 5. Global safe fallback pool
  const globalPool =
    language === "ta" ? TA_GLOBAL_FALLBACKS : EN_GLOBAL_FALLBACKS;
  for (const s of globalPool) tryAdd(s);

  // Absolute safety guarantee (in case a user has literally asked all pool items)
  const emergency =
    language === "ta"
      ? [
          "சுப்பிரமணியனின் போர்ட்ஃபோலியோ சுருக்கம்",
          "அவரது முக்கிய சாதனைகள்",
          "அவரது திட்டங்கள் பட்டியல்",
          "தொடர்பு விவரங்கள்",
        ]
      : [
          "Give me a quick recruiter summary",
          "List his verified certifications",
          "Highlight his top framework projects",
          "Share his contact and resume links",
        ];
  for (const s of emergency) {
    if (selected.length >= 4) break;
    if (!selected.includes(s)) selected.push(s);
  }

  return [selected[0], selected[1], selected[2], selected[3]];
}
