"use client";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import {
  Minus,
  Plus,
  Printer,
  Download,
  Maximize,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Modal } from "./common";
import { profile, github, experience, education } from "@/data/profile";
import { projects } from "@/data/projects";
import { skills } from "@/data/skills";
type Props = { panel: string; set: (s: string) => void; theme: () => void };
export default function Tools({ panel, set, theme }: Props) {
  const router = useRouter();
  const [q, query] = useState(""),
    [lines, log] = useState<string[]>([]),
    [page, turn] = useState(1),
    [zoom, scale] = useState(100),
    [full, expand] = useState(false),
    [status, info] = useState("");
  const history = useRef<HTMLPreElement>(null);
  const close = () => set("");
  useEffect(() => {
    history.current?.scrollTo(0, history.current.scrollHeight);
  }, [lines]);
  const commands: Record<string, string> = {
    whoami: profile.name,
    role: profile.roles
      .slice(0, 3)
      .map((s) => s.slice(0, -1))
      .join(" | "),
    about: profile.summary,
    skills: Object.values(skills)
      .flat()
      .map((t) => t[0])
      .join(", "),
    projects: projects.map((p) => p.name).join("\n"),
    experience: experience.map((e) => e[1] + " · " + e[2]).join("\n"),
    education: education[0].slice(0, 5).join(" · "),
    github,
    linkedin: profile.linkedin,
    contact: profile.email,
  };
  const help = Object.keys(commands).join("  ") + "  resume  clear  exit  help";
  if (panel === "terminal")
    return (
      <Modal title="SK / Developer mode" close={close} cls="terminal">
        <pre ref={history}>
          Available commands{"\n"}
          {help}
          {"\n"}
          {lines.join("\n")}
        </pre>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const c = q.trim().toLowerCase();
            query("");
            if (c === "exit") close();
            else if (c === "resume") set("resume");
            else if (c === "clear") log([]);
            else
              log([
                ...lines,
                "$ " + q,
                c === "help"
                  ? help
                  : Object.hasOwn(commands, c)
                    ? commands[c]
                    : "Unknown command. Type help.",
              ]);
          }}
        >
          $
          <input
            aria-label="Command"
            autoFocus
            maxLength={120}
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </form>
      </Modal>
    );
  if (panel === "resume")
    return (
      <Modal
        title="Subramanian K · Resume"
        close={close}
        cls={"pdf " + (full ? "full" : "")}
      >
        <div className="row toolbar">
          <button
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => turn(1)}
          >
            <ChevronLeft />
          </button>
          {page} / 2
          <button
            aria-label="Next page"
            disabled={page === 2}
            onClick={() => turn(2)}
          >
            <ChevronRight />
          </button>
          <button
            aria-label="Zoom out"
            disabled={zoom <= 60}
            onClick={() => scale(zoom - 20)}
          >
            <Minus />
          </button>
          {zoom}%
          <button
            aria-label="Zoom in"
            disabled={zoom >= 240}
            onClick={() => scale(zoom + 20)}
          >
            <Plus />
          </button>
          <button
            aria-label="Full screen"
            aria-pressed={full}
            onClick={() => expand(!full)}
          >
            <Maximize />
          </button>
          <button aria-label="Print" onClick={() => window.print()}>
            <Printer />
          </button>
          <a aria-label="Download PDF" download href={profile.resume}>
            <Download />
          </a>
          <a href={profile.resume} target="_blank" rel="noopener">
            PDF ↗
          </a>
        </div>
        <div className="reader" key={page}>
          <img
            style={{ width: zoom + "%" }}
            alt={"Subramanian K résumé page " + page}
            src={"/resume/" + page + ".webp"}
          />
        </div>
        <div className="print">
          {[1, 2].map((n) => (
            <img key={n} src={"/resume/" + n + ".webp"} alt="" />
          ))}
        </div>
      </Modal>
    );
  const actions: Record<string, () => void> = {
    "Go to Home": () => (location.hash = "home"),
    "View Projects": () => (location.hash = "projects"),
    "View Certifications": () => (location.hash = "certifications"),
    "Preview Resume": () => set("resume"),
    "Download Resume": () => {
      const a = document.createElement("a");
      a.download = "";
      a.href = profile.resume;
      a.click();
    },
    "Open GitHub": () => location.assign(github),
    "Open LinkedIn": () => location.assign(profile.linkedin),
    "Ask SK Personal AI": () => set("chat"),
    "Copy Email": async () => {
      try {
        await navigator.clipboard.writeText(profile.email);
        info("Email copied");
      } catch {
        info(profile.email);
      }
    },
    "Toggle Theme": theme,
    "Enable Recruiter View": () => router.push("/recruiter"),
    "Developer Mode": () => set("terminal"),
    "Contact Me": () => (location.hash = "contact"),
  };
  const matches = Object.keys(actions).filter((k) =>
    k.toLowerCase().includes(q.toLowerCase()),
  );
  function run(k: string) {
    if (!k) return;
    if (k !== "Copy Email") close();
    query("");
    actions[k]();
  }
  return (
    <Modal title="Quick commands" close={close}>
      <input
        autoFocus
        aria-label="Search commands"
        placeholder="Search commands…"
        value={q}
        onKeyDown={(e) => {
          if (e.key === "Enter") run(matches[0]);
        }}
        onChange={(e) => query(e.target.value)}
      />
      <p role="status">{status}</p>
      <div className="commands">
        {matches.map((k) => (
          <button key={k} onClick={() => run(k)}>
            {k}
          </button>
        ))}
        {!matches.length && "No matching commands"}
      </div>
    </Modal>
  );
}
