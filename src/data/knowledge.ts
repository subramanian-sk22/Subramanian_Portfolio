import { ASSISTANT_IDENTITY, PORTFOLIO_DATA } from "./portfolio-kb";
import { generateLocalResponse } from "@/lib/assistant/local-engine";

// Public initial suggestions displayed before the first question is sent.
export const questions: string[] = [...ASSISTANT_IDENTITY.initialSuggestions.en];

// Verified public portfolio data (no secrets, no server instructions).
export const knowledge = {
  ...PORTFOLIO_DATA,
  additional:
    "Google ADK bootcamp (skill badge), NPTEL Deep Learning, Azure AI Engineer Associate in progress. AWS AI Practitioner Challenge is training through Udacity only.",
};

// Backwards-compatible local responder returning markdown text.
export function answer(input: string): string {
  return generateLocalResponse({ question: input, modeLabel: "local" }).answer;
}
