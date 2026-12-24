import {
  ASSISTANT_IDENTITY,
  EXTERNAL_VERIFIED_LINKS,
  NAVIGATION_LINKS,
  PORTFOLIO_DATA,
  getProjectLinks,
  toThirdPerson,
} from "@/data/portfolio-kb";
import type { Project } from "@/data/projects";
import { detectLanguage, type AssistantLanguage } from "./language";
import { analyzeIntent } from "./intent";
import { resolveContext } from "./retrieval";
import {
  filterVerifiedSources,
  type AssistantMeta,
  type AssistantResponse,
  type ChatIntent,
  type HistoryMessage,
  type ResponseSource,
} from "./schema";
import { buildSuggestions } from "./suggestions";

function dedupeLinks(links: ResponseSource[]): ResponseSource[] {
  return filterVerifiedSources(
    links.map(({ label, href, type }) => ({ label, href, type })),
  );
}

function projectDetailAnswer(
  project: Project,
  qLower: string,
  lang: AssistantLanguage,
): { text: string; sources: ResponseSource[] } {
  const sources = getProjectLinks(project);
  const stackLine = project.stack.join(", ");

  // Contextual sub-question: technologies / stack
  if (/\b(tech|technolog|stack|language|built\s+with|framework|tool)\b|(தொழில்நுட்ப|மொழி)/i.test(qLower)) {
    const text =
      lang === "ta"
        ? `**${project.name}** பயன்படுத்தும் ${project.research ? "முன்மொழியப்பட்ட " : ""}தொழில்நுட்பங்கள்: **${stackLine}**.`
        : `**${project.name}** ${project.research ? "proposes" : "uses"}: **${stackLine}**. ${toThirdPerson(project.work)}`;
    return { text, sources };
  }

  // Contextual sub-question: open source
  if (/\b(open[\s-]?source|public\s+repo|license|free\s+to\s+use|source\s+code)\b|(ஓப்பன்\s*சோர்ஸ்)/i.test(qLower)) {
    const text = project.repo
      ? lang === "ta"
        ? `ஆம், **${project.name}** ஒரு பொது GitHub களஞ்சியத்தைக் கொண்டுள்ளது: [${project.name} GitHub](${project.repo}).`
        : `Yes — **${project.name}** has a verified public GitHub repository: [${project.name} on GitHub](${project.repo}).`
      : lang === "ta"
        ? `**${project.name}** திட்டத்திற்கான பொது GitHub இணைப்பு தற்போது போர்ட்ஃபோலியோவில் பட்டியலிடப்படவில்லை. திட்ட விவரங்களைப் பக்கத்தில் காணலாம்: [${project.name}](/projects/${project.id}).`
        : `A public GitHub repository link is not currently listed in Subramanian's portfolio for **${project.name}**. You can inspect the case study here: [${project.name}](/projects/${project.id}).`;
    return { text, sources };
  }

  // Contextual sub-question: where to find / link / repo
  if (/\b(where|find|link|url|repo|github|see\s+it|access|try|demo)\b|(எங்கே|இணைப்பு)/i.test(qLower)) {
    const parts: string[] = [
      `You can explore the case study at [${project.name}](/projects/${project.id}).`,
    ];
    if (project.repo) {
      parts.push(`The verified source repository is available at [${project.name} on GitHub](${project.repo}).`);
    } else {
      parts.push(`No external GitHub repository URL is currently published in the portfolio for ${project.name}.`);
    }
    return { text: parts.join(" "), sources };
  }

  // Contextual sub-question: benchmark / results / metrics
  if (/\b(result|results|benchmark|accuracy|score|metric|metrics|performance|achieve)\b/i.test(qLower)) {
    if (project.result) {
      return {
        text: `Verified result for **${project.name}**: ${project.result}`,
        sources,
      };
    }
    return {
      text: `No quantitative benchmark result is currently listed for **${project.name}**. Key focus: ${project.overview}`,
      sources,
    };
  }

  // Contextual sub-question: challenge / problem / solution / features / privacy
  if (/\b(privacy|security|keystore|encrypt)\b/i.test(qLower) && project.id === "milo") {
    return {
      text: `**MILO (Android)** keeps workspace records encrypted using **SQLite** and **Android Keystore**, and adds confirmation prompts for actions requiring approval. General AI questions can use the Gemini API with user approval.`,
      sources,
    };
  }

  if (/\b(leakage|data\s+leak|validation|split)\b/i.test(qLower) && project.id === "skflow-dsml") {
    return {
      text: `**SKFlow DSML** runs candidate models on a shared split, records validation metrics separately, and reserves a held-out test set for final evaluation so model selection does not overstate performance. It also supports group-aware and time-ordered validation.`,
      sources,
    };
  }

  if (/\b(code\s+generation|generate\s+dart|generate\s+flutter|export)\b/i.test(qLower) && project.id === "sk-canvas-zk-studios") {
    return {
      text: `**SK Canvas ZK Studios** uses a shared canvas definition for the visual editor, preview, and Flutter code generation — carrying layout coordinates directly into exported Dart source code.`,
      sources,
    };
  }

  if (/\b(tamil|voice)\b/i.test(qLower) && project.id === "milo") {
    return {
      text: `Yes — the **MILO** Android voice assistant supports **English and Tamil voice input**, along with conversational AI, smart reminders, notification assistance, widgets, and Quick Settings.`,
      sources,
    };
  }

  if (/\b(research|completed|status)\b/i.test(qLower) && project.research) {
    return {
      text: `**${project.name}** is a **research project currently in development**. ${project.overview} Proposed stack: **${stackLine}**.`,
      sources,
    };
  }

  // Full crisp overview
  const lines = [
    `**${project.name}**${project.research ? " *(research project in development)*" : ""} — ${project.subtitle}`,
    "",
    `**Overview:** ${project.overview}`,
    `**Problem:** ${project.problem}`,
    `**Solution:** ${project.solution}`,
    `**Contribution:** ${toThirdPerson(project.work)}`,
    `**${project.research ? "Proposed stack" : "Stack"}:** ${stackLine}`,
  ];
  if (project.result) lines.push(`**Verified result:** ${project.result}`);
  if (project.repo) {
    lines.push(`**Repository:** [${project.name} on GitHub](${project.repo})`);
  }
  return { text: lines.join("\n"), sources };
}

function repoDetailAnswer(repoName: string): {
  text: string;
  sources: ResponseSource[];
} {
  const repo = PORTFOLIO_DATA.githubSnapshot.repos.find(
    (r) => r.name.toLowerCase() === repoName.toLowerCase(),
  );
  const sources: ResponseSource[] = [EXTERNAL_VERIFIED_LINKS[0]];
  if (!repo) {
    return {
      text: ASSISTANT_IDENTITY.unavailableReply.en,
      sources,
    };
  }
  const linkedProject = PORTFOLIO_DATA.projects.find((p) =>
    p.repo?.toLowerCase().endsWith(`/${repo.name.toLowerCase()}`),
  );
  if (linkedProject?.repo) {
    sources.unshift(...getProjectLinks(linkedProject));
  }
  const parts = [
    `**${repo.name}** is listed in Subramanian's GitHub snapshot (${PORTFOLIO_DATA.githubSnapshot.date.slice(0, 10)}).`,
    `- **Primary language:** ${repo.language || "Not specified in snapshot"}`,
    `- **Last updated (snapshot):** ${repo.updated}`,
    repo.description
      ? `- **Description:** ${repo.description}`
      : "- **Description:** Not provided in the portfolio snapshot.",
  ];
  if (linkedProject?.repo) {
    parts.push(`- **Verified link:** [${repo.name}](${linkedProject.repo})`);
  } else {
    parts.push(
      `- **GitHub profile:** [${PORTFOLIO_DATA.profile.github}](${PORTFOLIO_DATA.github})`,
    );
  }
  return { text: parts.join("\n"), sources };
}

function conceptExplanationAnswer(qLower: string): {
  text: string;
  sources: ResponseSource[];
} {
  if (/\brag\b|retrieval[\s-]augmented/i.test(qLower)) {
    return {
      text: "**Retrieval-Augmented Generation (RAG)** connects a language model to external documents so it retrieves relevant context before answering. Subramanian is actively exploring RAG in his portfolio lab alongside AI agents and local LLMs.",
      sources: [NAVIGATION_LINKS.lab, NAVIGATION_LINKS.skills],
    };
  }
  if (/\bautoml\b|data\s+leakage/i.test(qLower)) {
    return {
      text: "**AutoML** automates preparing data, comparing candidate models, and selecting a strong pipeline. In **SKFlow DSML**, Subramanian separates validation results from a held-out test split to prevent data leakage and avoid overstating accuracy.",
      sources: getProjectLinks(PORTFOLIO_DATA.projects[0]),
    };
  }
  if (/\bflutter\b/i.test(qLower)) {
    return {
      text: "**Flutter** is a cross-platform UI toolkit using Dart. Subramanian uses it across **SK Canvas ZK Studios** (visual UI builder), **FuelWatch**, **FocusOS**, and **KATLOGIC AI**.",
      sources: [NAVIGATION_LINKS.projects, NAVIGATION_LINKS.skills],
    };
  }
  if (/\bagent|agentic\b/i.test(qLower)) {
    return {
      text: "**AI Agents** select tools, maintain context across steps, and execute multi-step workflows. Subramanian studies AI agents in his lab, holds Oracle's **Agentic AI Foundations Associate** credential, and completed the **Google Cloud ADK bootcamp**.",
      sources: [NAVIGATION_LINKS.lab, NAVIGATION_LINKS.certifications],
    };
  }
  if (/\breact\b/i.test(qLower)) {
    return {
      text: "**React** is a component-based web UI library. Subramanian used React and TypeScript during his open-source internship on the **Hushh Tech Website** and lists it in his proposed stack for **Intelligent Video Editing Automation**.",
      sources: [NAVIGATION_LINKS.skills, NAVIGATION_LINKS.experience],
    };
  }
  if (/\bmlops\b|\bdocker\b/i.test(qLower)) {
    return {
      text: "**MLOps & Docker** focus on packaging models in containers, deploying them reliably, and monitoring them in production. Subramanian is actively exploring both in his lab and cloud tools stack.",
      sources: [NAVIGATION_LINKS.lab, NAVIGATION_LINKS.skills],
    };
  }
  return {
    text: "Subramanian focuses on applying AI, machine learning, RAG, AI agents, Flutter, React, FastAPI, and cloud computing in practical software. Ask about a specific project to see how he uses these concepts.",
    sources: [NAVIGATION_LINKS.skills, NAVIGATION_LINKS.projects],
  };
}

export interface LocalAnswerOptions {
  question: string;
  history?: HistoryMessage[];
  askedQuestions?: string[];
  languagePreference?: "auto" | "en" | "ta";
  modeLabel?: AssistantMeta["mode"];
  fallbackUsed?: boolean;
  forcedIntent?: ChatIntent;
}

export function generateLocalResponse({
  question,
  history = [],
  askedQuestions = [],
  languagePreference = "auto",
  modeLabel = "local",
  fallbackUsed = false,
  forcedIntent,
}: LocalAnswerOptions): AssistantResponse {
  const lang = detectLanguage(question, languagePreference);
  const context = resolveContext(question, history, askedQuestions);
  const analysis = analyzeIntent(question, context);
  const intent = forcedIntent || analysis.intent;
  const qLower = question.toLowerCase();

  let answerText = "";
  let isRelevant = analysis.isRelevant;
  let sources: ResponseSource[] = [];
  let entityId = analysis.entityId;

  if (intent === "prompt_injection" || intent === "off_topic") {
    isRelevant = false;
    entityId = undefined;
    answerText =
      lang === "ta"
        ? ASSISTANT_IDENTITY.offTopicReply.ta
        : ASSISTANT_IDENTITY.offTopicReply.en;
    sources = [
      NAVIGATION_LINKS.projects,
      NAVIGATION_LINKS.skills,
      NAVIGATION_LINKS.contact,
    ];
  } else if (intent === "greeting") {
    answerText =
      lang === "ta"
        ? ASSISTANT_IDENTITY.welcome.ta
        : ASSISTANT_IDENTITY.welcome.en;
    sources = [NAVIGATION_LINKS.about, NAVIGATION_LINKS.projects];
  } else if (intent === "unavailable") {
    answerText =
      lang === "ta"
        ? ASSISTANT_IDENTITY.unavailableReply.ta
        : ASSISTANT_IDENTITY.unavailableReply.en;
    if (
      /\b(phone|email|contact|mail|reach|salary|ctc|compensation)\b/i.test(
        qLower,
      )
    ) {
      answerText +=
        lang === "ta"
          ? ` தொழில்முறை தொடர்புக்கு: ${PORTFOLIO_DATA.profile.email}.`
          : ` For professional enquiries, you can reach him via [${PORTFOLIO_DATA.profile.email}](mailto:${PORTFOLIO_DATA.profile.email}).`;
      sources = [EXTERNAL_VERIFIED_LINKS[2], NAVIGATION_LINKS.contact];
    } else {
      sources = [NAVIGATION_LINKS.projects, NAVIGATION_LINKS.recruiter];
    }
  } else if (intent === "introduction") {
    answerText =
      lang === "ta"
        ? `**சுப்பிரமணியன் கே** தமிழ்நாட்டின் திருச்சி பகுதியில் உள்ள **தனலட்சுமி சீனிவாசன் பல்கலைக்கழகத்தில்** இறுதியாண்டு **செயற்கை நுண்ணறிவு மற்றும் தரவு அறிவியல் (B.Tech AI & DS)** மாணவராக உள்ளார். அவர் AI உதவியாளர்கள், மொபைல் செயலிகள் மற்றும் ஃபுல்-ஸ்டாக் மென்பொருள்களை உருவாக்கி வருகிறார். அவரது முதன்மை மொழி **Python**.`
        : `**${PORTFOLIO_DATA.profile.name}** is a final-year **B.Tech Artificial Intelligence and Data Science** student at Dhanalakshmi Srinivasan University in Tamil Nadu, India. He builds intelligent applications combining **AI/ML, full-stack development, mobile apps, and cloud computing** — including developer frameworks like **SKFlow DSML** and **SK Canvas ZK Studios**.`;
    sources = [
      NAVIGATION_LINKS.about,
      NAVIGATION_LINKS.recruiter,
      NAVIGATION_LINKS.resume,
    ];
  } else if (intent === "contact") {
    answerText =
      lang === "ta"
        ? `சுப்பிரமணியன் கே அவர்களைத் தொடர்பு கொள்ள:\n- **மின்னஞ்சல்:** [${PORTFOLIO_DATA.profile.email}](mailto:${PORTFOLIO_DATA.profile.email})\n- **GitHub:** [${PORTFOLIO_DATA.profile.github}](${PORTFOLIO_DATA.github})\n- **LinkedIn:** [Subramanian K](${PORTFOLIO_DATA.profile.linkedin})\n- **இடம்:** ${PORTFOLIO_DATA.profile.location}`
        : `You can reach **Subramanian K** using his verified public details:\n- **Email:** [${PORTFOLIO_DATA.profile.email}](mailto:${PORTFOLIO_DATA.profile.email})\n- **GitHub:** [${PORTFOLIO_DATA.profile.github}](${PORTFOLIO_DATA.github})\n- **LinkedIn:** [Subramanian K](${PORTFOLIO_DATA.profile.linkedin})\n- **Location:** ${PORTFOLIO_DATA.profile.location}`;
    sources = [
      EXTERNAL_VERIFIED_LINKS[2],
      EXTERNAL_VERIFIED_LINKS[0],
      EXTERNAL_VERIFIED_LINKS[1],
      NAVIGATION_LINKS.resume,
    ];
  } else if (intent === "navigation") {
    answerText =
      "Use the verified portfolio links below to jump directly to his projects, certifications, recruiter view, resume PDF, GitHub, or contact section.";
    sources = [
      NAVIGATION_LINKS.projects,
      NAVIGATION_LINKS.certifications,
      NAVIGATION_LINKS.resume,
      NAVIGATION_LINKS.contact,
    ];
  } else if (intent === "technical_skills" || intent === "ai_ml") {
    const groups = PORTFOLIO_DATA.skills;
    const mentionsSpecific = {
      flutter: /\bflutter|dart|mobile|android\b/i.test(qLower),
      react: /\breact|typescript|javascript|frontend|web\b/i.test(qLower),
      cloud: /\bcloud|aws|azure|oracle|docker|devops|mlops\b/i.test(qLower),
      ai: intent === "ai_ml" || /\bai|ml|python|llm|rag|agent|deep\b/i.test(qLower),
    };

    if (mentionsSpecific.flutter && !mentionsSpecific.react && !mentionsSpecific.cloud) {
      answerText = `**Mobile & Flutter skills:** ${groups["Mobile development"].map((s) => s[0]).join(", ")}.\n\nHe applied Flutter/Dart across **SK Canvas ZK Studios** (visual UI builder), **FuelWatch**, **FocusOS**, and **KATLOGIC AI**, and native **Java/Android SDK** on **MILO**.`;
    } else if (mentionsSpecific.react && !mentionsSpecific.flutter && !mentionsSpecific.cloud) {
      answerText = `**Frontend & Web skills:** ${groups["Frontend development"].map((s) => s[0]).join(", ")}, paired with **Backend:** ${groups["Backend development"].map((s) => s[0]).join(", ")}.\n\nHe contributed React and TypeScript enhancements to the **Hushh Tech Website** during his open-source internship.`;
    } else if (mentionsSpecific.cloud && !mentionsSpecific.flutter && !mentionsSpecific.react) {
      answerText = `**Cloud & Development Tools:** ${groups["Cloud & development tools"].map((s) => s[0]).join(", ")}.\n\nHe holds the **Oracle Cloud Infrastructure Certified Architect Associate** credential, completed Udacity's **AWS AI Practitioner Challenge** course, and has **Microsoft Azure AI Engineer Associate** in progress.`;
    } else {
      const lines = Object.entries(groups).map(
        ([group, items]) => `- **${group}:** ${items.map((t) => t[0]).join(", ")}`,
      );
      answerText =
        lang === "ta"
          ? `சுப்பிரமணியனின் முதன்மை மொழி **Python**. முக்கிய திறன்கள்:\n${lines.join("\n")}`
          : `**Python** is Subramanian's primary language. Here are his verified technical skills:\n\n${lines.join("\n")}`;
    }
    sources = [NAVIGATION_LINKS.skills, NAVIGATION_LINKS.projects];
  } else if (intent === "frameworks") {
    const filtered = PORTFOLIO_DATA.projects.filter(
      (p) =>
        p.categories.includes(1) &&
        (!/python|flutter/.test(qLower) ||
          p.stack.some((s) => qLower.includes(s.toLowerCase()))),
    );
    answerText =
      filtered.length > 0
        ? filtered
            .map(
              (p) =>
                `- **${p.name}** — ${p.overview}${p.repo ? ` ([GitHub](${p.repo}))` : ""}`,
            )
            .join("\n")
        : PORTFOLIO_DATA.projects
            .filter((p) => p.categories.includes(1))
            .map((p) => `- **${p.name}** — ${p.overview}`)
            .join("\n");
    sources = filtered.flatMap((p) => getProjectLinks(p)).slice(0, 4);
  } else if (intent === "open_source") {
    const openProjects = PORTFOLIO_DATA.projects.filter((p) => Boolean(p.repo));
    answerText = [
      "Verified open-source projects and libraries in Subramanian's portfolio:",
      "",
      ...openProjects.map(
        (p) =>
          `- **${p.name}** — ${p.subtitle} ([GitHub](${p.repo}))`,
      ),
      "",
      `Explore more public repositories on his GitHub profile: [${PORTFOLIO_DATA.profile.github}](${PORTFOLIO_DATA.github}).`,
    ].join("\n");
    sources = [
      ...openProjects.map((p) => ({
        id: `repo-${p.id}`,
        label: p.name,
        href: p.repo!,
        type: "external" as const,
      })),
      EXTERNAL_VERIFIED_LINKS[0],
    ];
  } else if (intent === "github") {
    const snap = PORTFOLIO_DATA.githubSnapshot;
    const langs = Object.entries(snap.langs)
      .map(([k, v]) => `${k} (${v})`)
      .join(", ");
    answerText = [
      `GitHub profile: **[${PORTFOLIO_DATA.profile.github}](${PORTFOLIO_DATA.github})**`,
      "",
      `Dated portfolio snapshot (${snap.date.slice(0, 10)}) lists **${snap.count} public repositories** across languages: ${langs}.`,
      "",
      "Confirmed repository links in the portfolio:",
      "- **skflow-dsml** (Python AutoML framework)",
      "- **SK_canvas_ZK_studios** (Flutter visual UI builder)",
      "- **hushh_Tech_website** (Open-source React/TypeScript website)",
      "",
      "Other repository names present in the snapshot (without descriptions in portfolio metadata): `LLM_SCRATCH`, `AutoML`, `ML-Project`.",
    ].join("\n");
    sources = [
      EXTERNAL_VERIFIED_LINKS[0],
      ...PORTFOLIO_DATA.projects
        .filter((p) => p.repo)
        .map((p) => ({
          id: `repo-${p.id}`,
          label: `${p.name} Repo`,
          href: p.repo!,
          type: "external" as const,
        })),
    ];
  } else if (intent === "project_detail" && entityId) {
    const comparedProjects = /\b(compare|comparison|vs\b|versus|difference)\b/i.test(qLower)
      ? PORTFOLIO_DATA.projects.filter(
          (p) =>
            qLower.includes(p.name.toLowerCase()) ||
            qLower.includes(p.id.split("-")[0]) ||
            (p.id === "sk-canvas-zk-studios" && qLower.includes("canvas")),
        )
      : [];
    if (comparedProjects.length >= 2) {
      const pair = comparedProjects.slice(0, 2);
      answerText = pair
        .map(
          (p) =>
            `**${p.name}** — ${p.subtitle}\n- Stack: ${p.stack.join(", ")}\n- Focus: ${p.overview}${p.repo ? `\n- Repo: [GitHub](${p.repo})` : ""}`,
        )
        .join("\n\n");
      sources = [...getProjectLinks(pair[0]), ...getProjectLinks(pair[1])].slice(0, 4);
    } else if (entityId.startsWith("repo-")) {
      const result = repoDetailAnswer(entityId.slice(5));
      answerText = result.text;
      sources = result.sources;
    } else {
      const project = PORTFOLIO_DATA.projects.find((p) => p.id === entityId);
      if (project) {
        const result = projectDetailAnswer(project, qLower, lang);
        answerText = result.text;
        sources = result.sources;
      } else {
        answerText = ASSISTANT_IDENTITY.unavailableReply[lang];
        sources = [NAVIGATION_LINKS.projects];
      }
    }
  } else if (intent === "projects_overview") {
    const onlyAi = /\bai\b|\bml\b|machine\s*learning/i.test(qLower);
    const list = onlyAi
      ? PORTFOLIO_DATA.projects.filter((p) => p.categories.includes(2))
      : PORTFOLIO_DATA.projects;
    answerText = [
      onlyAi
        ? "Subramanian's verified **AI & ML projects**:"
        : "Subramanian's verified **portfolio projects**:",
      "",
      ...list.map(
        (p) =>
          `- **${p.name}**${p.research ? " *(research in development)*" : ""} — ${p.subtitle}`,
      ),
      "",
      "Ask about any project by name for its problem, solution, stack, and repository link.",
    ].join("\n");
    sources = [NAVIGATION_LINKS.projects, EXTERNAL_VERIFIED_LINKS[0]];
  } else if (intent === "experience") {
    const matched = PORTFOLIO_DATA.experience.find(([, org]) => {
      const firstToken = org.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
      return firstToken.length >= 3 && new RegExp(`\\b${firstToken}\\b`, "i").test(qLower);
    });
    if (matched) {
      const [date, org, role, mode, desc] = matched;
      answerText = `**${org}** — ${role}${date ? ` (${date})` : ""}${mode ? ` · ${mode}` : ""}\n\n${toThirdPerson(desc)}`;
    } else {
      answerText = [
        "Subramanian's verified internships and training:",
        "",
        ...PORTFOLIO_DATA.experience.map(
          ([date, org, role, mode]) =>
            `- **${org}** — ${role}${date ? ` (${date})` : ""}${mode ? ` · ${mode}` : ""}`,
        ),
      ].join("\n");
    }
    sources = [NAVIGATION_LINKS.experience, NAVIGATION_LINKS.recruiter];
  } else if (intent === "education") {
    answerText = PORTFOLIO_DATA.education
      .map(([date, org, degree, location, grade, coursework]) => {
        const header = `- **${org}** — ${degree} (${date}, ${location}, **${grade}**)`;
        return coursework ? `${header}\n  Coursework: ${coursework}` : header;
      })
      .join("\n\n");
    sources = [NAVIGATION_LINKS.about, NAVIGATION_LINKS.resume];
  } else if (intent === "certifications") {
    const filterIssuer = ["oracle", "sap", "udacity", "aws", "azure", "google", "nptel"].find(
      (k) => qLower.includes(k),
    );
    if (filterIssuer === "azure") {
      answerText =
        "**Microsoft Azure AI Engineer Associate** is currently **in progress** (not yet earned).";
    } else if (filterIssuer === "google") {
      answerText =
        "Subramanian completed the **Google Cloud Agent Development Kit (ADK) bootcamp** (skill badge available at `/certificates/google-adk.png`).";
    } else if (filterIssuer === "nptel") {
      answerText =
        "Subramanian lists **NPTEL Deep Learning** coursework in his portfolio (no attached certificate PDF).";
    } else if (filterIssuer === "aws" || filterIssuer === "udacity") {
      const aws = PORTFOLIO_DATA.credentials.find((c) => c.id === "aws-udacity")!;
      answerText = `**${aws.issuer} — ${aws.fullTitle}** (issued ${aws.issued}). Note: this is a **Udacity course completion**, not an official AWS certification exam.`;
    } else {
      const creds = filterIssuer
        ? PORTFOLIO_DATA.credentials.filter(
            (c) => c.issuer.toLowerCase() === filterIssuer,
          )
        : PORTFOLIO_DATA.credentials;
      answerText = [
        ...creds.map(
          (c) =>
            `- **${c.issuer} · ${c.fullTitle}** — ${c.type || "Certification"}, issued ${c.issued}${c.expires ? ` (expires ${c.expires})` : ""}`,
        ),
        "",
        "**Additional training & progress:** Google Cloud ADK bootcamp (skill badge), NPTEL Deep Learning, and Microsoft Azure AI Engineer Associate *(in progress)*. Note: AWS AI Practitioner Challenge is a **Udacity course completion**, not an AWS certification.",
      ].join("\n");
    }
    sources = [NAVIGATION_LINKS.certifications, NAVIGATION_LINKS["google-adk-badge"]];
  } else if (intent === "research") {
    answerText = [
      "Areas Subramanian is currently exploring in **The Lab**:",
      "",
      ...PORTFOLIO_DATA.lab.map(
        ([topic, status, desc]) =>
          `- **${topic}** *(${status})* — ${toThirdPerson(desc)}`,
      ),
    ].join("\n");
    sources = [NAVIGATION_LINKS.lab, NAVIGATION_LINKS.projects];
  } else if (intent === "awards") {
    answerText = [
      "Verified first-prize achievements:",
      "",
      ...PORTFOLIO_DATA.awards.map((a) => `- **First prize** — ${a}`),
    ].join("\n");
    sources = [NAVIGATION_LINKS.certifications, NAVIGATION_LINKS.recruiter];
  } else if (intent === "career_goals") {
    if (/\bhire|strength|stand\s+out|why\b/i.test(qLower)) {
      answerText =
        "Subramanian combines **AI/ML engineering** with **mobile and full-stack software development**. Verified highlights:\n\n- Built two developer frameworks: **SKFlow DSML** (Python AutoML) and **SK Canvas ZK Studios** (Flutter visual UI builder)\n- At **Hushh Technologies**, contributed **10+ feature enhancements/fixes** and tested **20+ REST API endpoints**\n- Holds **Oracle** and **SAP** AI, agentic, cloud, and backend certifications\n- Won **three first prizes** across hackathon, paper presentation, and model presentation events";
    } else {
      answerText =
        "Subramanian's long-term goal is to become an **AI Engineer** who develops reliable, scalable, and meaningful intelligent systems. He is open to **AI engineering, full-stack development, cloud computing opportunities, internships, freelance work, and technical collaborations**.";
    }
    sources = [
      NAVIGATION_LINKS.recruiter,
      NAVIGATION_LINKS.resume,
      NAVIGATION_LINKS.contact,
    ];
  } else if (intent === "interests") {
    answerText = PORTFOLIO_DATA.interests
      .map(([name, desc]) => `- **${name}** — ${desc}`)
      .join("\n");
    sources = [NAVIGATION_LINKS.about, NAVIGATION_LINKS.lab];
  } else if (intent === "concept_explanation") {
    const result = conceptExplanationAnswer(qLower);
    answerText = result.text;
    sources = result.sources;
  } else {
    answerText = ASSISTANT_IDENTITY.unavailableReply[lang];
    sources = [NAVIGATION_LINKS.projects, NAVIGATION_LINKS.contact];
  }

  const suggestions = buildSuggestions({
    intent,
    entityId,
    currentQuestion: question,
    answerText,
    askedQuestions: context.askedQuestions,
    language: lang,
  });

  return {
    answer: answerText,
    intent,
    isRelevant,
    suggestions,
    sources: dedupeLinks(sources),
    meta: {
      mode: modeLabel,
      language: lang,
      ...(entityId ? { entity: entityId } : {}),
      ...(fallbackUsed ? { fallbackUsed: true } : {}),
    },
  };
}
