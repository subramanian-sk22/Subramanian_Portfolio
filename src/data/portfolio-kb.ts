import assistantProfile from "./assistant-profile.json";
import {
  profile,
  github,
  experience,
  education,
  awards,
  lab,
  interests,
  purposes,
} from "./profile";
import { projects, categories, type Project } from "./projects";
import { credentials } from "./certifications";
import { skills } from "./skills";
import githubSnapshot from "./github.json";

export type KnowledgeSection =
  | "profile"
  | "skills"
  | "project"
  | "repository"
  | "experience"
  | "education"
  | "certification"
  | "training"
  | "research"
  | "awards"
  | "interests"
  | "contact"
  | "career";

export interface VerifiedLink {
  id: string;
  label: string;
  href: string;
  type: "internal" | "external";
}

export interface KnowledgeDocument {
  id: string;
  section: KnowledgeSection;
  title: string;
  content: string;
  keywords: string[];
  entityId?: string;
  links: VerifiedLink[];
}

export function toThirdPerson(text: string): string {
  return text
    .replace(/\bI'm\b/g, "He's")
    .replace(/\bI’m\b/g, "He’s")
    .replace(/\bI am\b/g, "He is")
    .replace(/\bI've\b/g, "He's")
    .replace(/\bI'd\b/g, "He'd")
    .replace(/\bI built\b/g, "He built")
    .replace(/\bI developed\b/g, "He developed")
    .replace(/\bI implemented\b/g, "He implemented")
    .replace(/\bI created\b/g, "He created")
    .replace(/\bI designed\b/g, "He designed")
    .replace(/\bI used\b/g, "He used")
    .replace(/\bI cleaned\b/g, "He cleaned")
    .replace(/\bI paired\b/g, "He paired")
    .replace(/\bI separated\b/g, "He separated")
    .replace(/\bI kept\b/g, "He kept")
    .replace(/\bI enjoy\b/g, "He enjoys")
    .replace(/\bI want\b/g, "He wants")
    .replace(/\bI study\b/g, "He studies")
    .replace(/\bmy\b/gi, (m) => (m[0] === "M" ? "His" : "his"))
    .replace(/\bme\b/gi, (m) => (m[0] === "M" ? "Him" : "him"))
    .replace(/\bI\b/g, "He");
}

export const ASSISTANT_IDENTITY = {
  name: assistantProfile.name,
  owner: assistantProfile.owner,
  role: assistantProfile.role,
  welcome: assistantProfile.welcome,
  offTopicReply: assistantProfile.offTopicReply,
  unavailableReply: assistantProfile.unavailableReply,
  initialSuggestions: assistantProfile.initialSuggestions,
} as const;

export const PROJECT_ALIASES: Record<string, string[]> =
  assistantProfile.projectAliases;

export const NAVIGATION_LINKS: Record<string, VerifiedLink> =
  Object.fromEntries(
    assistantProfile.navigationLinks.map((link) => [
      link.id,
      {
        id: link.id,
        label: link.label,
        href: link.href,
        type: link.type === "external" ? "external" : "internal",
      },
    ]),
  );

export const EXTERNAL_VERIFIED_LINKS: VerifiedLink[] = [
  { id: "github", label: "Explore GitHub", href: github, type: "external" },
  {
    id: "linkedin",
    label: "Connect on LinkedIn",
    href: profile.linkedin,
    type: "external",
  },
  {
    id: "email",
    label: "Email Subramanian",
    href: `mailto:${profile.email}`,
    type: "external",
  },
];

const projectRepoLinks: VerifiedLink[] = projects
  .filter((p): p is Project & { repo: string } => Boolean(p.repo))
  .map((p) => ({
    id: `repo-${p.id}`,
    label: `${p.name} on GitHub`,
    href: p.repo,
    type: "external",
  }));

const projectCaseLinks: VerifiedLink[] = projects.map((p) => ({
  id: `project-${p.id}`,
  label: `View ${p.name}`,
  href: `/projects/${p.id}`,
  type: "internal",
}));

const certificateLinks: VerifiedLink[] = credentials.flatMap((c) => [
  {
    id: `cert-verify-${c.id}`,
    label: `Verify ${c.issuer} ${c.title}`,
    href: c.verify,
    type: "external" as const,
  },
  {
    id: `cert-pdf-${c.id}`,
    label: `${c.title} PDF`,
    href: `/certificates/${c.id}.pdf`,
    type: "internal" as const,
  },
]);

export const VERIFIED_LINKS: VerifiedLink[] = [
  ...Object.values(NAVIGATION_LINKS),
  ...EXTERNAL_VERIFIED_LINKS,
  ...projectRepoLinks,
  ...projectCaseLinks,
  ...certificateLinks,
];

export const VERIFIED_HREF_SET: ReadonlySet<string> = new Set(
  VERIFIED_LINKS.map((l) => l.href),
);

export function getProjectLinks(project: Project): VerifiedLink[] {
  const out: VerifiedLink[] = [
    {
      id: `project-${project.id}`,
      label: `View ${project.name}`,
      href: `/projects/${project.id}`,
      type: "internal",
    },
  ];
  if (project.repo) {
    out.push({
      id: `repo-${project.id}`,
      label: `${project.name} GitHub`,
      href: project.repo,
      type: "external",
    });
  }
  return out;
}

function buildDocuments(): KnowledgeDocument[] {
  const docs: KnowledgeDocument[] = [];

  docs.push({
    id: "profile-summary",
    section: "profile",
    title: "Profile & Introduction",
    content: [
      `${profile.name} is a final-year Artificial Intelligence and Data Science engineering student at Dhanalakshmi Srinivasan University, Trichy, Tamil Nadu, India.`,
      toThirdPerson(profile.intro),
      profile.bio.map(toThirdPerson).join(" "),
      `Personal quote: "${profile.quote}"`,
      ...Object.entries(profile.facts).map(([k, v]) => `${k}: ${v}`),
    ].join(" "),
    keywords: [
      "who",
      "about",
      "subramanian",
      "intro",
      "introduce",
      "background",
      "summary",
      "student",
      "tamil nadu",
      "location",
      "quote",
    ],
    links: [NAVIGATION_LINKS.about, NAVIGATION_LINKS.recruiter, NAVIGATION_LINKS.resume],
  });

  docs.push({
    id: "career-goals",
    section: "career",
    title: "Career Objectives & Opportunities",
    content: [
      "Long-term goal: Become an AI Engineer who develops reliable, scalable and meaningful intelligent systems.",
      `Open to: ${purposes.join(", ")}.`,
      "Target interests: AI engineering, full-stack software development, cloud computing and technical collaborations.",
      `Public contact: ${profile.email}`,
    ].join(" "),
    keywords: [
      "career",
      "goal",
      "objective",
      "role",
      "job",
      "opportunity",
      "hire",
      "recruiter",
      "internship opportunity",
      "freelance",
      "open to",
    ],
    links: [NAVIGATION_LINKS.recruiter, NAVIGATION_LINKS.resume, NAVIGATION_LINKS.contact],
  });

  docs.push({
    id: "contact-info",
    section: "contact",
    title: "Public Professional Contact Details",
    content: [
      `Email: ${profile.email}`,
      `Location: ${profile.location}`,
      `GitHub: ${github}`,
      `LinkedIn: ${profile.linkedin}`,
      `Resume PDF: ${profile.resume}`,
      "No personal phone number or private address is published in the portfolio.",
    ].join(" | "),
    keywords: [
      "contact",
      "email",
      "mail",
      "reach",
      "connect",
      "linkedin",
      "github",
      "resume",
      "cv",
      "download",
    ],
    links: [
      EXTERNAL_VERIFIED_LINKS[2],
      EXTERNAL_VERIFIED_LINKS[0],
      EXTERNAL_VERIFIED_LINKS[1],
      NAVIGATION_LINKS.resume,
    ],
  });

  for (const [group, items] of Object.entries(skills)) {
    docs.push({
      id: `skills-${group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      section: "skills",
      title: `Skills — ${group}`,
      content: items
        .map(([name, desc]) => `${name}: ${toThirdPerson(desc)}`)
        .join(" | "),
      keywords: [
        "skill",
        "skills",
        "technology",
        "technologies",
        "stack",
        group.toLowerCase(),
        ...items.map(([name]) => name.toLowerCase()),
      ],
      links: [NAVIGATION_LINKS.skills, NAVIGATION_LINKS.projects],
    });
  }

  for (const project of projects) {
    const categoryNames = project.categories
      .map((idx) => categories[idx])
      .filter(Boolean);
    const aliases = PROJECT_ALIASES[project.id] || [];
    docs.push({
      id: `project-${project.id}`,
      section: "project",
      entityId: project.id,
      title: project.name,
      content: [
        `${project.name} — ${project.subtitle}${project.research ? " (Research project, in development)" : ""}.`,
        `Categories: ${categoryNames.join(", ")}.`,
        `Overview: ${project.overview}`,
        `Problem: ${project.problem}`,
        `Solution: ${project.solution}`,
        `Contribution: ${toThirdPerson(project.work)}`,
        `${project.research ? "Proposed stack" : "Stack"}: ${project.stack.join(", ")}.`,
        `Key features: ${project.features.join(", ")}.`,
        `Challenge: ${toThirdPerson(project.challenge)}`,
        project.result ? `Verified result: ${project.result}` : "",
        `Future direction: ${project.future}`,
        project.repo
          ? `Verified open-source GitHub repository: ${project.repo}`
          : "No public GitHub repository URL is listed in the portfolio for this project.",
      ]
        .filter(Boolean)
        .join(" "),
      keywords: [
        project.id,
        project.name.toLowerCase(),
        ...aliases,
        ...categoryNames.map((c) => c.toLowerCase()),
        ...project.stack.map((s) => s.toLowerCase()),
        "project",
        project.repo ? "open source" : "",
      ].filter(Boolean),
      links: getProjectLinks(project),
    });
  }

  for (const repo of githubSnapshot.repos) {
    if (
      !assistantProfile.verifiedGithubRepos.includes(repo.name)
    )
      continue;
    const matchedProject = projects.find((p) =>
      p.repo?.toLowerCase().endsWith(`/${repo.name.toLowerCase()}`),
    );
    docs.push({
      id: `repo-${repo.name.toLowerCase()}`,
      section: "repository",
      entityId: matchedProject?.id || `repo-${repo.name.toLowerCase()}`,
      title: `GitHub Repository — ${repo.name}`,
      content: [
        `Repository: ${profile.github}/${repo.name}.`,
        `Language: ${repo.language || "Not specified in snapshot"}.`,
        `Last updated in snapshot (${githubSnapshot.date.slice(0, 10)}): ${repo.updated}.`,
        repo.description
          ? `Description: ${repo.description}`
          : "No description is provided in the portfolio GitHub snapshot; do not invent features for this repository.",
        matchedProject?.repo
          ? `Confirmed URL: ${matchedProject.repo}`
          : `Listed under profile: ${github} (no separate repository URL confirmed in projects metadata).`,
      ].join(" "),
      keywords: [
        "github",
        "repo",
        "repository",
        "open source",
        repo.name.toLowerCase(),
        repo.language?.toLowerCase() || "",
      ].filter(Boolean),
      links: matchedProject?.repo
        ? getProjectLinks(matchedProject)
        : [EXTERNAL_VERIFIED_LINKS[0]],
    });
  }

  docs.push({
    id: "github-overview",
    section: "repository",
    title: "GitHub Profile Snapshot",
    content: `GitHub handle: ${profile.github} (${github}). Dated snapshot (${githubSnapshot.date.slice(0, 10)}) records ${githubSnapshot.count} public repositories across languages: ${Object.entries(
      githubSnapshot.langs,
    )
      .map(([lang, count]) => `${lang} (${count})`)
      .join(", ")}. Featured repositories with confirmed links in the portfolio: skflow-dsml, SK_canvas_ZK_studios, hushh_Tech_website. Additional repository names in the snapshot include LLM_SCRATCH (Jupyter Notebook), AutoML (Python), and ML-Project.`,
    keywords: [
      "github",
      "repositories",
      "repos",
      "open source",
      "contributions",
      "languages",
      "stars",
    ],
    links: [EXTERNAL_VERIFIED_LINKS[0], NAVIGATION_LINKS.projects],
  });

  for (const [date, org, role, mode, desc] of experience) {
    docs.push({
      id: `exp-${org.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      section: "experience",
      title: `${org} — ${role}`,
      content: [
        `Organization: ${org}.`,
        `Role: ${role}.`,
        date ? `Period: ${date}.` : "Period: Not dated in portfolio.",
        mode ? `Format: ${mode}.` : "",
        `Summary: ${toThirdPerson(desc)}`,
      ]
        .filter(Boolean)
        .join(" "),
      keywords: [
        "experience",
        "internship",
        "intern",
        "training",
        "work",
        org.toLowerCase(),
        role.toLowerCase(),
      ],
      links: [NAVIGATION_LINKS.experience, NAVIGATION_LINKS.recruiter],
    });
  }

  for (const [date, org, degree, location, grade, coursework] of education) {
    docs.push({
      id: `edu-${org.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      section: "education",
      title: `${org} — ${degree}`,
      content: [
        `Institution: ${org}.`,
        `Program: ${degree}.`,
        `Status/Period: ${date}.`,
        `Location: ${location}.`,
        `Academic score: ${grade}.`,
        coursework ? `Relevant coursework: ${coursework}` : "",
      ]
        .filter(Boolean)
        .join(" "),
      keywords: [
        "education",
        "college",
        "university",
        "school",
        "degree",
        "btech",
        "cgpa",
        "marks",
        "coursework",
        org.toLowerCase(),
      ],
      links: [NAVIGATION_LINKS.about, NAVIGATION_LINKS.resume],
    });
  }

  for (const cert of credentials) {
    docs.push({
      id: `cert-${cert.id}`,
      section: "certification",
      title: `${cert.issuer} — ${cert.fullTitle}`,
      content: [
        `Issuer: ${cert.issuer}.`,
        `Title: ${cert.fullTitle}.`,
        `Type: ${cert.type || "Certification"}.`,
        `Issued: ${cert.issued}.`,
        cert.expires ? `Expires: ${cert.expires}.` : "",
        `Verification link: ${cert.verify}`,
      ]
        .filter(Boolean)
        .join(" "),
      keywords: [
        "certificate",
        "certification",
        "certifications",
        "credential",
        "badge",
        cert.issuer.toLowerCase(),
        cert.title.toLowerCase(),
      ],
      links: [
        NAVIGATION_LINKS.certifications,
        {
          id: `cert-verify-${cert.id}`,
          label: `Verify ${cert.issuer}`,
          href: cert.verify,
          type: "external",
        },
      ],
    });
  }

  for (const training of assistantProfile.additionalTraining) {
    docs.push({
      id: `training-${training.id}`,
      section: "training",
      title: training.title,
      content: `${training.title}. Status: ${training.status}. ${training.note}`,
      keywords: [
        "training",
        "certification",
        "bootcamp",
        "badge",
        "course",
        training.title.toLowerCase(),
      ],
      links: training.href
        ? [
            NAVIGATION_LINKS.certifications,
            {
              id: `link-${training.id}`,
              label: "View Skill Badge",
              href: training.href,
              type: "internal",
            },
          ]
        : [NAVIGATION_LINKS.certifications],
    });
  }

  for (const [topic, status, desc] of lab) {
    docs.push({
      id: `lab-${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      section: "research",
      title: `Research & Exploration — ${topic}`,
      content: `${topic} (${status}). ${toThirdPerson(desc)}`,
      keywords: [
        "research",
        "lab",
        "exploring",
        "learning",
        "currently",
        "rag",
        "mlops",
        "agents",
        "llm",
        topic.toLowerCase(),
      ],
      links: [NAVIGATION_LINKS.lab, NAVIGATION_LINKS.projects],
    });
  }

  docs.push({
    id: "awards",
    section: "awards",
    title: "Awards & First Prizes",
    content: `Verified first-prize achievements: ${awards.join(" | ")}.`,
    keywords: [
      "award",
      "awards",
      "prize",
      "hackathon",
      "achievement",
      "achievements",
      "paper presentation",
      "competition",
    ],
    links: [NAVIGATION_LINKS.certifications, NAVIGATION_LINKS.recruiter],
  });

  docs.push({
    id: "interests",
    section: "interests",
    title: "Personal Interests",
    content: interests
      .map(([name, desc]) => `${name}: ${desc}`)
      .join(" | "),
    keywords: [
      "interest",
      "interests",
      "hobby",
      "hobbies",
      "free time",
      "chess",
      "writing",
      "video editing",
    ],
    links: [NAVIGATION_LINKS.lab, NAVIGATION_LINKS.about],
  });

  return docs;
}

export const KNOWLEDGE_DOCUMENTS: KnowledgeDocument[] = buildDocuments();

export const PORTFOLIO_DATA = {
  profile,
  github,
  githubSnapshot: {
    date: githubSnapshot.date,
    count: githubSnapshot.count,
    langs: githubSnapshot.langs,
    repos: githubSnapshot.repos.filter((r) =>
      assistantProfile.verifiedGithubRepos.includes(r.name),
    ),
  },
  projects,
  credentials,
  experience,
  education,
  skills,
  awards,
  lab,
  interests,
  additionalTraining: assistantProfile.additionalTraining,
};
