import Link from "next/link";
import { notFound } from "next/navigation";
import { projects } from "@/data/projects";
import { Preview, Diagram } from "@/components/Work";
import MiloButton from "@/components/MiloButton";
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.id }));
}
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = projects.find((p) => p.id === slug);
  return {
    title: p?.name + " | Subramanian K",
    description: p?.overview,
    alternates: { canonical: "/projects/" + slug },
  };
}
export default async function Case({ params }: Props) {
  const { slug } = await params,
    p = projects.find((p) => p.id === slug);
  if (!p) notFound();
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  return (
    <main className="case wrap">
      <Link href="/#projects">← All projects</Link>
      <div className="split">
        <div>
          <span className="label">
            {p.research ? "Research · In development" : p.subtitle}
          </span>
          <h1>{p.name}</h1>
          <p>{p.overview}</p>
          <a className="btn primary" href="#demo">
            Try the demo ↓
          </a>
          {p.repo && (
            <a className="btn" href={p.repo}>
              GitHub ↗
            </a>
          )}
        </div>
        <div id="demo">
          <Preview p={p} />
        </div>
      </div>
      <div className="split">
        <div>
          <h2>The problem</h2>
          <p>{p.problem}</p>
        </div>
        <div>
          <h2>{p.research ? "Proposed solution" : "The solution"}</h2>
          <p>{p.solution}</p>
        </div>
      </div>
      <h2>My contribution</h2>
      <p>{p.work}</p>
      <h2>{p.research ? "Proposed architecture" : "Architecture"}</h2>
      <Diagram p={p} />
      <div className="tags">
        {p.stack.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <h2>{p.research ? "Proposed capabilities" : "Key features"}</h2>
      <ul>
        {p.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <h2>Engineering challenge</h2>
      <p>{p.challenge}</p>
      {p.result && (
        <>
          <h2>Results</h2>
          <p>{p.result}</p>
        </>
      )}
      <h2>Future improvements</h2>
      <p>{p.future}</p>
      <Link className="btn" href={"/projects/" + next.id}>
        Next project · {next.name} →
      </Link>
      {p.id === "milo" && <MiloButton />}
    </main>
  );
}
