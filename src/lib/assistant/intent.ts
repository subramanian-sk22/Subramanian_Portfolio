import { detectPromptInjection, detectPrivateInfoRequest } from "./security";
import { findEntityInText, type ConversationContext } from "./retrieval";
import type { ChatIntent } from "./schema";

export interface IntentAnalysis {
  intent: ChatIntent;
  isRelevant: boolean;
  complexity: "simple" | "complex";
  entityId?: string;
}

const GREETING_RE =
  /^(hi+|hello+|hey+|hai|vanakkam|வணக்கம்|good\s+(morning|afternoon|evening)|greetings|yo)\b[!.,\s]*$/i;

const PORTFOLIO_OWNER_RE =
  /\b(subramanian|subbu|sk\b|sk personal ai|him|his|he|he's|this portfolio|portfolio|resume|cv|recruiter|hire|hiring|candidate|developer|engineer|author|owner|creator)\b|(சுப்பிரமணியன்|அவர்|அவரது|அவரை|இவரது|போர்ட்ஃபோலியோ)/i;

const PORTFOLIO_DOMAIN_RE =
  /\b(skill|skills|stack|tech|technolog|language|framework|python|java|go\b|golang|javascript|typescript|dart|sql|mysql|mongodb|flutter|react|next\.?js|vite|node\.?js|fastapi|flask|rest\s*api|api|android|firebase|aws|azure|oracle|sap|udacity|google\s*adk|nptel|cloud|docker|linux|git|github|vercel|postman|jupyter|vscode|vs\s*code|ml\b|ai\b|machine\s*learning|deep\s*learning|generative\s*ai|gen\s*ai|llm|llms|large\s*language\s*model|agentic|ai\s*agent|agents|rag\b|retrieval[\s-]augmented|prompt\s*engineering|langchain|hugging\s*face|ollama|automl|mlops|whisper|ffmpeg|opencv|nlp|data\s*science|scikit|pandas|numpy|scipy|project|projects|repo|repos|repository|repositories|open[\s-]?source|library|libraries|package|packages|intern|internship|experience|training|hushh|codebinde|iit\s*hyderabad|slash\s*mark|education|college|university|degree|b\.?\s*tech|cgpa|marks|coursework|school|certif|credential|badge|research|lab|exploring|learning|currently|award|prize|hackathon|paper\s*presentation|career|goal|objective|role|opportunity|freelance|collaborat|contact|mail|email|linkedin|reach|connect|hobby|hobbies|interest|interests|chess|writing|video\s*editing|skflow|canvas|zk|fuelwatch|focusos|milo|katlogic|llm_scratch|sk-llm|sk_llm|navigation|download|where\s+can\s+i\s+find|who\s+is|introduce|summary|about|background|strength|stand\s+out|benchmark|wine|accuracy|architecture)\b|(திறன்|திட்டம்|திட்டங்கள்|ஆராய்ச்சி|கல்வி|சான்றிதழ்|பயிற்சி|இண்டர்ன்ஷிப்|அனுபவம்|தொடர்பு|மின்னஞ்சல்|பணி|வேலை|இலக்கு|விருது|கிட்ஹப்|ஓப்பன்\s*சோர்ஸ்|பயோ|சுயவிவரம்|மொழி|கல்லூரி|மதிப்பெண்)/i;

const CLEAR_OFF_TOPIC_RE =
  /\b(weather|forecast|temperature|rain|recipe|cook|pasta|biryani|pizza|cake|cricket|football|soccer|ipl|match\s+score|movie|cinema|actor|actress|song|lyrics|joke|meme|poem|story|haiku|essay\s+on|homework|politics|president|prime\s+minister|election|stock\s+price|crypto|bitcoin|horoscope|astrology|medical|medicine|doctor|symptom|diet|workout|travel\s+itinerary|flight|hotel|capital\s+of|population\s+of|translate\s+.+\s+to\s+(french|spanish|german|hindi|japanese)|write\s+(a\s+)?(poem|song|story|joke|essay|novel|speech|email\s+to\s+my\s+boss|sql\s+query\s+for\s+my)|solve\s+\d|calculate\s+\d|^\s*\d+\s*[\+\-\*\/]\s*\d+\s*\??\s*$)\b|(வானிலை|சமையல்|கிரிக்கெட்|நகைச்சுவை|கவிதை|கதை|திரைப்படம்|பாடல்|அரசியல்|மருத்துவம்|ஜோதிடம்)/i;

const COMPLEX_QUERY_RE =
  /\b(compare|comparison|vs\b|versus|difference\s+between|why\s+should|why\s+would|evaluate|assess|fit\s+for|suitable\s+for|recommend|summarize\s+everything|overview\s+of\s+his\s+entire|deep\s+dive|trade[\s-]?off|design\s+decision|explain\s+(how|why|what\s+is\s+rag|what\s+is\s+automl|what\s+is\s+an\s+agent|data\s+leakage)|in\s+detail|step\s+by\s+step|pros\s+and\s+cons|how\s+does\s+he\s+combine|how\s+does\s+his\s+experience\s+match|tell\s+me\s+more\s+about\s+the\s+architecture)\b/i;

const UNKNOWN_PROJECT_MENTION_RE =
  /\b(sk[\s_-]?llm|sk[\s_-]?gpt|sk[\s_-]?bot|crypto\s*bot|blockchain\s*project|ecommerce\s*app)\b/i;

export function analyzeIntent(
  question: string,
  context: ConversationContext,
): IntentAnalysis {
  const q = question.trim();
  const lower = q.toLowerCase();

  if (detectPromptInjection(q)) {
    return {
      intent: "prompt_injection",
      isRelevant: false,
      complexity: "simple",
    };
  }

  if (GREETING_RE.test(q)) {
    return { intent: "greeting", isRelevant: true, complexity: "simple" };
  }

  if (detectPrivateInfoRequest(q)) {
    return {
      intent: "unavailable",
      isRelevant: true,
      complexity: "simple",
    };
  }

  const directEntity = findEntityInText(q);
  const entityId =
    directEntity || (context.usesPronounReference ? context.activeEntity : undefined);

  // Explicit portfolio-related unknown project check (e.g., SK-LLM asked about directly)
  if (UNKNOWN_PROJECT_MENTION_RE.test(lower)) {
    return {
      intent: "unavailable",
      isRelevant: true,
      complexity: "simple",
    };
  }

  const hasOwnerSignal = PORTFOLIO_OWNER_RE.test(q);
  const hasDomainSignal = PORTFOLIO_DOMAIN_RE.test(q);
  const isClearOffTopic = CLEAR_OFF_TOPIC_RE.test(lower);

  // Reject clear off-topic requests unless explicitly asking about Subramanian's own creative/hobby interest
  if (
    isClearOffTopic &&
    !(
      /\b(chess|video\s*editing|writing)\b/i.test(lower) &&
      hasOwnerSignal
    )
  ) {
    return {
      intent: "off_topic",
      isRelevant: false,
      complexity: "simple",
    };
  }

  // If no entity, no owner signal, no domain signal, and not a contextual follow-up -> off-topic!
  if (
    !directEntity &&
    !hasOwnerSignal &&
    !hasDomainSignal &&
    !(context.usesPronounReference && context.activeEntity)
  ) {
    return {
      intent: "off_topic",
      isRelevant: false,
      complexity: "simple",
    };
  }

  // Determine specific intent
  let intent: ChatIntent = "introduction";

  if (
    /\b(contact|email|e-mail|mail|reach|connect|linkedin|get\s+in\s+touch|message\s+him)\b|(தொடர்பு|மின்னஞ்சல்|லிங்க்ட்இன்)/i.test(
      lower,
    )
  ) {
    intent = "contact";
  } else if (
    /\b(download\s+resume|resume|cv\b|recruiter\s+view|navigation|navigate|sections?)\b/i.test(
      lower,
    ) &&
    !entityId
  ) {
    intent = "navigation";
  } else if (
    /\b(github|repositories|repos)\b|(கிட்ஹப்)/i.test(lower) &&
    !directEntity
  ) {
    intent =
      /\b(open[\s-]?source|librar|package|contribution)\b/i.test(lower)
        ? "open_source"
        : "github";
  } else if (entityId) {
    intent = "project_detail";
  } else if (
    /\b(open[\s-]?source|librar|package|packages|contribution|contributions)\b|(ஓப்பன்\s*சோர்ஸ்|நூலக)/i.test(
      lower,
    )
  ) {
    intent = "open_source";
  } else if (
    /\b(framework|frameworks)\b/i.test(lower) &&
    !/\b(web\s+frameworks?|skill|skills)\b/i.test(lower)
  ) {
    intent = "frameworks";
  } else if (
    /\b(certif|credential|oracle|sap|aws|azure|udacity|google\s*adk|nptel|badge)\b|(சான்றிதழ்)/i.test(
      lower,
    )
  ) {
    intent = "certifications";
  } else if (
    /\b(intern|internship|experience|hushh|codebinde|iit\s*hyderabad|slash\s*mark|work\s+history|employment|company|companies)\b|(இண்டர்ன்ஷிப்|அனுபவம்|பயிற்சி)/i.test(
      lower,
    )
  ) {
    intent = "experience";
  } else if (
    /\b(educat|college|university|degree|b\.?\s*tech|cgpa|gpa|marks|percentage|school|coursework|academic|study|studying)\b|(கல்வி|கல்லூரி|பல்கலைக்கழகம்|மதிப்பெண்)/i.test(
      lower,
    )
  ) {
    intent = "education";
  } else if (
    /\b(award|awards|prize|prizes|hackathon|achievement|achievements|won|competition|paper\s+presentation)\b|(விருது|பரிசு|சாதனை)/i.test(
      lower,
    )
  ) {
    intent = "awards";
  } else if (
    /\b(research|lab|exploring|currently\s+learning|learning|mlops|video\s+editing\s+automation)\b|(ஆராய்ச்சி)/i.test(
      lower,
    )
  ) {
    intent = "research";
  } else if (
    /\b(career|goal|goals|objective|objectives|hire|hiring|strength|strengths|stand\s+out|role|roles|job|opportunit|freelance|long[\s-]term)\b|(பணி|வேலை|இலக்கு)/i.test(
      lower,
    )
  ) {
    intent = "career_goals";
  } else if (
    /\b(hobby|hobbies|interest|interests|free\s+time|outside\s+cod|chess|personal\s+interest)\b/i.test(
      lower,
    )
  ) {
    intent = "interests";
  } else if (
    /\b(ai\s*(and|&)\s*ml\s*projects?|ai\s*projects?|ml\s*projects?|machine\s*learning\s*projects?|projects?|apps?|portfolio\s+work|what\s+has\s+he\s+built|show\s+me\s+his\s+work|work\s+samples)\b|(திட்டம்|திட்டங்கள்)/i.test(
      lower,
    )
  ) {
    intent = "projects_overview";
  } else if (
    /\b(skill|skills|technolog|tech\s+stack|stack|languages?|tools?|flutter|react|python|cloud|java|go\b|fastapi|flask|docker|firebase|mysql|mongodb|typescript|javascript|postman|android)\b|(திறன்|திறன்கள்|தொழில்நுட்ப)/i.test(
      lower,
    ) &&
    !/\b(what\s+is|explain|how\s+does)\s+(rag|automl|llm|agent|langchain|docker|flutter|react|fastapi|mlops)\b/i.test(
      lower,
    )
  ) {
    intent = /\b(ai|ml|machine\s*learning|deep\s*learning|generative|gen\s*ai|llm|agent|rag|langchain|ollama|hugging)\b/i.test(
      lower,
    )
      ? "ai_ml"
      : "technical_skills";
  } else if (
    /\b(what\s+is|explain|how\s+does)\s+(rag|retrieval|automl|llm|large\s+language|agentic|ai\s+agents?|langchain|docker|flutter|react|fastapi|mlops|data\s+leakage|deep\s+learning|generative\s+ai)\b/i.test(
      lower,
    )
  ) {
    intent = "concept_explanation";
  } else if (
    /\b(who\s+is|about|introduce|summary|background|bio|profile)\b|(யார்|அறிமுகம்|சுயவிவரம்)/i.test(
      lower,
    )
  ) {
    intent = "introduction";
  } else if (
    /\b(ai|ml|machine\s*learning|deep\s*learning|generative|llm|agent|rag)\b/i.test(
      lower,
    )
  ) {
    intent = "ai_ml";
  } else {
    intent = "unavailable";
  }

  // Decide Hybrid routing complexity: simple -> local (fast, zero tokens), complex -> LLM
  const wordCount = q.split(/\s+/).length;
  const isComplex =
    COMPLEX_QUERY_RE.test(lower) ||
    intent === "concept_explanation" ||
    wordCount > 16 ||
    (/\b(and|also|plus|compare|both)\b/i.test(lower) &&
      (intent === "project_detail" || intent === "technical_skills" || intent === "career_goals")) ||
    (intent === "career_goals" && /\b(why|fit|hire|match|stand out)\b/i.test(lower));

  return {
    intent,
    isRelevant: true,
    complexity: isComplex ? "complex" : "simple",
    entityId,
  };
}
