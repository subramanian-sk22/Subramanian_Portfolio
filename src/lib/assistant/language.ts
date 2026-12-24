export type AssistantLanguage = "en" | "ta";

const TAMIL_SCRIPT_RE = /[\u0B80-\u0BFF]/;
const EXPLICIT_TAMIL_RE =
  /\b(in tamil|reply in tamil|answer in tamil|tamil la|tamilil|tamizh)\b/i;

export function detectLanguage(
  text: string,
  preference: "auto" | "en" | "ta" = "auto",
): AssistantLanguage {
  if (preference === "ta" || preference === "en") return preference;
  if (TAMIL_SCRIPT_RE.test(text) || EXPLICIT_TAMIL_RE.test(text)) return "ta";
  return "en";
}
