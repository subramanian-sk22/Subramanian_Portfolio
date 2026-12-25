"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Code2,
  FileText,
  ChessKnight,
  Brain,
  Clapperboard,
  CheckCircle,
  Send,
} from "lucide-react";
import { skills } from "@/data/skills";
import {
  experience,
  education,
  lab,
  awards,
  interests,
  profile,
  github,
  purposes,
} from "@/data/profile";
import { credentials } from "@/data/certifications";
import { projects } from "@/data/projects";
import { Modal, Title, Brand } from "./common";
export function About() {
  return (
    <section className="section wrap split about" id="about">
      <div className="aboutPhoto">
        <img
          src="/images/portrait.webp"
          loading="lazy"
          width="760"
          height="760"
          alt="Subramanian K"
        />
        <em>Subramanian K</em>
      </div>
      <div>
        <Title label="01 / About me">
          Curious by nature.
          <br />
          <em>An engineer by choice.</em>
        </Title>
        <p>{profile.summary}</p>
        {profile.bio.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <details>
          <summary>
            Quick information <ChevronDown />
          </summary>
          {Object.entries(profile.facts).map(([k, v]) => (
            <p key={k}>
              <b>{k}</b> · {v}
            </p>
          ))}
        </details>
        <blockquote>“{profile.quote}”</blockquote>
      </div>
    </section>
  );
}
export function Skills() {
  const [tech, set] = useState<[string, string, string?]>();
  const related = tech ? projects.filter((p) => p.stack.includes(tech[0])) : [];
  const logos = [
    "python",
    "go",
    "javascript",
    "typescript",
    "dart",
    "mysql",
    "langchain",
    "ollama",
    "react",
    "html5",
    "fastapi",
    "flask",
    "flutter",
    "firebase",
    "mongodb",
    "aws",
    "docker",
    "linux",
    "git",
    "github",
    "vercel",
    "postman",
  ];
  return (
    <section id="skills" className="section wrap split">
      <Title label="02 / Expertise">
        The tools behind
        <br />
        <em>my ideas.</em>
      </Title>
      <div>
        {Object.entries(skills).map(([group, items], i) => (
          <details key={group} open={i === 0}>
            <summary>
              {group}
              <ChevronDown />
            </summary>
            <div className="row chips">
              {items.map((t) => (
                <button key={t[0]} onClick={() => set(t)}>
                  {t[2] || logos.includes(t[0].toLowerCase()) ? (
                    <Brand name={t[2] || t[0].toLowerCase()} />
                  ) : (
                    <Code2 />
                  )}
                  {t[0]}
                </button>
              ))}
            </div>
          </details>
        ))}
      </div>
      {tech && (
        <Modal title={tech[0]} close={() => set(undefined)}>
          <p>{tech[1]}</p>
          {related.map((p) => (
            <p key={p.id}>
              <Link href={"/projects/" + p.id}>
                {p.name} {p.research ? "· Proposed stack" : ""} ↗
              </Link>
              <br />
              {p.work}
              {p.repo && <a href={p.repo}> View GitHub ↗</a>}
            </p>
          ))}
        </Modal>
      )}
    </section>
  );
}
export function Experience() {
  return (
    <section id="experience" className="section wrap">
      <Title label="05 / Experience">
        Learning through
        <br />
        <em>real-world experience.</em>
      </Title>
      <div className="timeline">
        {experience.map(([date, org, role, location, desc], i) => (
          <details open={i === 0} key={org}>
            <summary>
              <span>
                <small>{date || "Internship"}</small>
                <b>{org}</b>
                {role}
              </span>
              <ChevronDown />
            </summary>
            <p>
              {location && (
                <strong>
                  {location}
                  <br />
                </strong>
              )}
              {desc}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
export function Education() {
  return (
    <section className="section wrap">
      <Title label="06 / Education">
        Building strong <em>foundations.</em>
      </Title>
      <div className="split">
        {education.map(([date, org, course, location, grade, subjects]) => (
          <article key={org}>
            <small>
              {date} · {grade}
            </small>
            <h3>{org}</h3>
            <p>
              {course}
              <br />
              {location}
            </p>
            {subjects && (
              <details>
                <summary>
                  Relevant coursework
                  <ChevronDown />
                </summary>
                <p>{subjects}</p>
              </details>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
export function Credentials() {
  const [filter, set] = useState("All"),
    [cert, show] = useState<(typeof credentials)[number]>();
  const providers = [
    "All",
    "Oracle",
    "SAP",
    "Udacity",
    "Google",
    "NPTEL",
    "Microsoft",
  ];
  return (
    <section id="certifications" className="section wrap">
      <Title label="Global certifications & training">
        Always learning.
        <br />
        <em>Always improving.</em>
      </Title>
      <div className="chips row">
        {providers.map((n) => (
          <button key={n} aria-pressed={n === filter} onClick={() => set(n)}>
            {n}
          </button>
        ))}
      </div>
      <div className="certGrid">
        {credentials
          .filter((c) => filter === "All" || c.issuer === filter)
          .sort((a, b) => a.issuer.localeCompare(b.issuer))
          .map((c) => (
            <button className="cert" key={c.id} onClick={() => show(c)}>
              <span className="thumb">
                <img
                  loading="lazy"
                  src={"/certificates/" + c.id + ".webp"}
                  alt=""
                />
              </span>
              <span className="row">
                <Brand name={c.issuer.toLowerCase()} />
                {c.issuer} · {c.type || "Certification"}
              </span>
              <b>{c.title} ↗</b>
              <small>{c.issued}</small>
            </button>
          ))}
      </div>
      {["Google", "NPTEL", "Microsoft"]
        .filter((n) => n === filter || filter === "All")
        .map((n) => (
          <div key={n} className="learning">
            {n === "Google" ? (
              <a href="/certificates/google-adk.png">
                Google Cloud · Agent Development Kit bootcamp · View skill badge
                ↗
              </a>
            ) : n === "NPTEL" ? (
              "NPTEL · Deep Learning"
            ) : (
              "Microsoft · Azure AI Engineer Associate — In progress"
            )}
          </div>
        ))}
      {cert && (
        <Modal
          title={cert.issuer + " · " + (cert.type || "Certification")}
          close={() => show(undefined)}
        >
          <img
            className="certificate"
            src={"/certificates/" + cert.id + ".webp"}
            alt={cert.title + " certificate for Subramanian K"}
          />
          <h3>{cert.fullTitle}</h3>
          <p>
            Issued {cert.issued}
            {cert.expires ? " · Expires " + cert.expires : ""}
          </p>
          <div className="row">
            <a
              className="btn primary"
              target="_blank"
              rel="noopener"
              href={cert.verify}
            >
              Verify with {cert.issuer === "SAP" ? "Credly" : cert.issuer} ↗
            </a>
            <a
              className="btn"
              target="_blank"
              rel="noopener"
              href={"/certificates/" + cert.id + ".pdf"}
            >
              Open PDF ↗
            </a>
          </div>
        </Modal>
      )}
      <details>
        <summary>
          Achievements · Three first prizes <ChevronDown />
        </summary>
        {awards.map((a) => (
          <p key={a}>{a}</p>
        ))}
      </details>
    </section>
  );
}
export function Lab() {
  return (
    <>
      <section id="lab" className="section wrap split">
        <div>
          <Title label="07 / The lab">
            Exploring
            <br />
            <em>what's next.</em>
          </Title>
          <p>
            A space for experiments, research ideas and technologies I'm
            currently exploring.
          </p>
        </div>
        <div>
          {lab.map(([name, status, desc]) => (
            <details key={name}>
              <summary>
                <span>
                  <small>{status}</small>
                  {name}
                </span>
                <ChevronDown />
              </summary>
              <p>{desc}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="section wrap">
        <Title label="Personal interests">
          Beyond the <em>keyboard.</em>
        </Title>
        <p>
          Outside software development, I enjoy exploring emerging technologies,
          playing chess, writing technical content and understanding how
          intelligent systems work.
        </p>
        <div className="hobbies">
          {interests.map(([n, d], i) => {
            const Icon = [ChessKnight, FileText, Brain, Clapperboard][i];
            return (
              <details key={n}>
                <summary>
                  <Icon />
                  {n}
                </summary>
                <p>{d}</p>
              </details>
            );
          })}
        </div>
      </section>
    </>
  );
}
export function Contact() {
  const [status, set] = useState(""),
    [busy, wait] = useState(false),
    [success, done] = useState(false),
    [link, mailto] = useState("");
  const start = useRef(0);
  useEffect(() => {
    start.current = Date.now();
  }, []);
  return (
    <section id="contact" className="section wrap">
      <Title label="08 / Contact">
        Let's build something
        <br />
        <em>meaningful together.</em>
      </Title>
      <div className="split">
        <div>
          <p>{profile.contact}</p>
          <p>{profile.location}</p>
          <a href={"mailto:" + profile.email}>{profile.email} ↗</a>
          <p>
            <a href={profile.linkedin}>LinkedIn ↗</a> ·{" "}
            <a href={github}>GitHub ↗</a>
          </p>
        </div>
        <form
          className="contactForm"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const f = e.currentTarget,
              values = Object.fromEntries(new FormData(f));
            const organization = String(values.organization || "").trim();
            const fallbackHref =
              "mailto:" +
              profile.email +
              "?subject=" +
              encodeURIComponent("Portfolio · " + String(values.purpose || "")) +
              "&body=" +
              encodeURIComponent(
                [
                  "Name: " + String(values.name || "").trim(),
                  "Email: " + String(values.email || "").trim(),
                  ...(organization ? ["Organization: " + organization] : []),
                  "",
                  String(values.message || "").trim(),
                ].join("\n"),
              );
            done(false);
            wait(true);
            set("Sending…");
            mailto("");
            try {
              const res = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...values,
                  elapsed: Date.now() - start.current,
                }),
                signal: AbortSignal.timeout(14000),
              });
              const json = await res.json();
              if (!res.ok) {
                set(json.error);
                mailto(fallbackHref);
                return;
              }
              set("Waiting for delivery confirmation…");
              for (let i = 0; i < 6; i++) {
                await new Promise((r) => setTimeout(r, 2200));
                const result = await fetch(
                  "/api/contact?" + new URLSearchParams(json),
                  { cache: "no-store", signal: AbortSignal.timeout(7500) },
                );
                if (!result.ok) break;
                const receipt = await result.json();
                if (receipt.delivered) {
                  done(true);
                  set(
                    "Thank you for reaching out. Your message has been received. I'll get back to you soon.",
                  );
                  f.reset();
                  return;
                }
                if (receipt.failed) {
                  set("Delivery failed. Please contact me directly by email.");
                  mailto(fallbackHref);
                  return;
                }
              }
              set("Message submitted. Delivery is still unconfirmed.");
              mailto(fallbackHref);
            } catch {
              set("Unable to confirm delivery. Please contact me by email.");
              mailto(fallbackHref);
            } finally {
              wait(false);
            }
          }}
        >
          <label>
            Full name
            <input
              autoComplete="name"
              name="name"
              required
              minLength={2}
              maxLength={100}
            />
          </label>
          <label>
            Email address
            <input
              autoComplete="email"
              type="email"
              required
              name="email"
              maxLength={254}
            />
          </label>
          <label>
            Organization (optional)
            <input
              name="organization"
              autoComplete="organization"
              maxLength={120}
            />
          </label>
          <label>
            Purpose of contact
            <select name="purpose" required defaultValue="">
              <option disabled value="">
                Select a purpose
              </option>
              {purposes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <input
            type="text"
            name="website"
            hidden
            tabIndex={-1}
            autoComplete="off"
          />
          <label>
            Message
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={3000}
              rows={4}
            />
          </label>
          <button className="btn primary" disabled={busy}>
            {busy ? "Sending…" : "Send message"} <Send />
          </button>
          <p role="status">
            {success && <CheckCircle />}
            {status}
          </p>
          {link && <a href={link}>Open in email app ↗</a>}
        </form>
      </div>
    </section>
  );
}
