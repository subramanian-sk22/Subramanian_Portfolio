import Link from "next/link";
import { profile, experience, education, github } from "@/data/profile";
import { credentials } from "@/data/certifications";
import { skills } from "@/data/skills";
import { projects } from "@/data/projects";
export const metadata = {
  title: "Recruiter View | Subramanian K",
  alternates: { canonical: "/recruiter" },
};
export default function Recruiter() {
  return (
    <main className="recruit wrap">
      <div className="row spread">
        <Link href="/">← Full portfolio</Link>
        <a className="btn primary" download href={profile.resume}>
          Download Resume ↓
        </a>
      </div>
      <h1>{profile.name}</h1>
      <strong>AI Engineer · Full-Stack Developer · {profile.location}</strong>
      <p>
        {profile.summary} {profile.intro}
      </p>
      <div className="row">
        <a href={"mailto:" + profile.email}>{profile.email}</a>
        <a href={github}>GitHub ↗</a>
        <a href={profile.linkedin}>LinkedIn ↗</a>
      </div>
      <h2>Technical skills</h2>
      {Object.entries(skills).map(([name, items]) => (
        <p key={name}>
          <b>{name}</b> · {items.map((t) => t[0]).join(", ")}
        </p>
      ))}
      <h2>Selected work</h2>
      {projects.map((p) => (
        <p key={p.id}>
          <Link href={"/projects/" + p.id}>{p.name} ↗</Link> · {p.overview}{" "}
          {p.result}
        </p>
      ))}
      <h2>Experience</h2>
      {experience.map(([d, n, r, , t]) => (
        <p key={n}>
          <b>
            {n} · {r}
          </b>{" "}
          {d}
          <br />
          {t}
        </p>
      ))}
      <h2>Education</h2>
      {education.map(([d, n, r, , score]) => (
        <p key={n}>
          <b>{n}</b> · {r} · {d} · {score}
        </p>
      ))}
      <h2>Certifications &amp; training</h2>
      {credentials.map((c) => (
        <p key={c.id}>
          <a href={c.verify}>
            {c.issuer} · {c.title} ↗
          </a>{" "}
          {c.type || ""}
        </p>
      ))}
      <a className="btn" href={"mailto:" + profile.email}>
        Contact me ↗
      </a>
    </main>
  );
}
