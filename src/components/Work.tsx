"use client";
import { useEffect, useState, type CSSProperties } from "react";
import {
  ArrowUpRight,
  MapPin,
  RotateCcw,
  GitPullRequest,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { categories, projects, type Project } from "@/data/projects";
import VoiceMeter from "./VoiceMeter";
import { Title, Orb, ask } from "./common";
function Focus() {
  const [s, time] = useState(1500),
    [run, start] = useState(false);
  useEffect(() => {
    if (!run) return;
    const end = Date.now() + s * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      time(left);
      if (!left) start(false);
    }, 1000);
    return () => clearInterval(id);
  }, [run, s]);
  return (
    <div className="phone">
      <b>FocusOS</b>
      <div
        className="dial"
        style={{
          background: "conic-gradient(var(--tone) " + s / 15 + "%,#33344a 0)",
        }}
      >
        <b>
          {String(Math.floor(s / 60)).padStart(2, "0")}:
          {String(s % 60).padStart(2, "0")}
        </b>
      </div>
      <div className="row">
        <button
          onClick={() => {
            if (!s) time(1500);
            start(!run);
          }}
        >
          {run ? "Pause" : "Start focus"}
        </button>
        <button
          aria-label="Reset timer"
          onClick={() => {
            start(false);
            time(1500);
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <div className="bars">
        {[36, 70, 47, 80, 60, 95, 52].map((n) => (
          <i key={n} style={{ height: n + "%" }} />
        ))}
      </div>
    </div>
  );
}
function Demo({ id }: { id: string }) {
  const [v, select] = useState(0),
    [reply, setReply] = useState(false),
    [cut, setCut] = useState(50),
    [mode, setMode] = useState("Balanced");
  useEffect(() => {
    setReply(false);
    const t = setTimeout(() => setReply(true), 850);
    return () => clearTimeout(t);
  }, [v]);
  if (id === "skflow-dsml") return <Benchmark />;
  if (id === "sk-canvas-zk-studios") return <CanvasBuilder />;
  if (id === "focusos") return <Focus />;
  if (id === "fuelwatch")
    return (
      <div className="phone">
        <b>FuelWatch</b>
        <div className="map">
          <svg viewBox="0 0 200 210">
            <path
              d={
                [
                  "M38 177 L107 147 77 88 139 55",
                  "M38 177 L107 147 77 88 41 105",
                  "M38 177 L107 147 162 125 176 150",
                ][v]
              }
            />
            <circle cx="38" cy="177" r="6" fill="white" />
          </svg>
          {[
            [70, 26],
            [20, 50],
            [88, 71],
          ].map(([x, y], i) => (
            <button
              aria-label={"Station " + (i + 1)}
              key={i}
              style={{ left: x + "%", top: y + "%" }}
              aria-pressed={i === v}
              onClick={() => select(i)}
            >
              <MapPin />
            </button>
          ))}
        </div>
        <strong aria-live="polite">
          {["North · Available", "West · Low fuel", "East · Available"][v]}
        </strong>
        <button onClick={() => select((v + 1) % 3)}>Change stop →</button>
      </div>
    );
  if (id === "milo")
    return (
      <div className="demoMilo">
        <VoiceMeter />
        <button onClick={ask}>Ask SK Personal AI ↗</button>
      </div>
    );
  if (id === "katlogic-ai")
    return (
      <div className="phone messages">
        <b>KATLOGIC AI</b>
        <p>How can I help?</p>
        <strong>{v ? "What is an API?" : "What is Flutter?"}</strong>
        <p aria-live="polite">
          {reply
            ? v
              ? "An API lets applications exchange requests and responses."
              : "A toolkit for building apps across platforms from one codebase."
            : "Typing…"}
        </p>
        <button onClick={() => select(1 - v)}>Try another question</button>
      </div>
    );
  if (id === "video-automation")
    return (
      <div className="editor">
        <span>Sample footage · 10:00</span>
        <div className="clips">
          {Array.from({ length: 50 }, (_, i) => (
            <i
              key={i}
              style={{
                opacity: (i * 37) % 50 < cut / 2 ? 1 : 0.12,
                height: 25 + ((i * 23) % 62) + "%",
              }}
            />
          ))}
        </div>
        <b>
          {cut}% retained · {Math.floor(cut / 10)}:
          {String((cut * 6) % 60).padStart(2, "0")}
        </b>
        <div className="row">
          {["Mild", "Balanced", "Aggressive", "Custom"].map((n, i) => (
            <button
              key={n}
              aria-pressed={mode === n}
              onClick={() => {
                setMode(n);
                setCut([80, 50, 20, cut][i]);
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <input
          type="range"
          aria-label="Custom retention"
          min="1"
          max="100"
          value={cut}
          onChange={(e) => {
            setMode("Custom");
            setCut(+e.target.value);
          }}
        />
      </div>
    );
  return (
    <div className="editor">
      <GitPullRequest />
      <h3>Hushh Tech</h3>
      <div className="row">
        {["Interface", "API", "Review"].map((n, i) => (
          <button aria-pressed={i === v} key={n} onClick={() => select(i)}>
            {n}
          </button>
        ))}
      </div>
      <p>
        {
          [
            "Build the feature in a React component and check its responsive layout.",
            "Inspect the endpoint response in Postman and compare it with the frontend data model.",
            "Submit a GitHub pull request, respond to review feedback and retest the change.",
          ][v]
        }
      </p>
    </div>
  );
}
export function Preview({ p }: { p: Project }) {
  return (
    <div className="preview" style={{ "--tone": p.color } as CSSProperties}>
      <small>{p.research ? "Research simulation" : "Interactive demo"}</small>
      <Demo id={p.id} />
    </div>
  );
}
export function Diagram({ p }: { p: Project }) {
  const [index, set] = useState(0);
  return (
    <div className="diagram">
      <div className="row">
        {p.flow.map(([n], i) => (
          <button aria-pressed={i === index} key={n} onClick={() => set(i)}>
            {n}
          </button>
        ))}
      </div>
      <p aria-live="polite">{p.flow[index][1]}</p>
    </div>
  );
}
export function Work() {
  const [filter, set] = useState(0);
  return (
    <>
      <section id="projects" className="section wrap">
        <Title label="03 / Selected work">
          Ideas turned
          <br />
          into <em>software.</em>
        </Title>
        <p>
          My latest projects are two developer frameworks. SKFlow DSML compares
          machine learning pipelines in Python, and SK Canvas ZK Studios turns
          visual layouts into Flutter code.
        </p>
        <div className="chips row">
          {categories.map((c, i) => (
            <button key={c} aria-pressed={i === filter} onClick={() => set(i)}>
              {c}
            </button>
          ))}
        </div>
        {projects
          .filter((p) => !filter || p.categories.includes(filter))
          .map((p) => (
            <article className="showcase" key={p.id}>
              <Preview p={p} />
              <div>
                <span className="label">
                  0{projects.indexOf(p) + 1} /{" "}
                  {p.research ? "Research · In development" : p.subtitle}
                </span>
                <h3>{p.name}</h3>
                <p>{p.overview}</p>
                <div className="tags">
                  {p.stack.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
                <Link className="btn" href={"/projects/" + p.id}>
                  View case study <ArrowUpRight />
                </Link>
                {p.repo && (
                  <a
                    className="icon"
                    href={p.repo}
                    aria-label="GitHub repository"
                  >
                    <ExternalLink />
                  </a>
                )}
              </div>
            </article>
          ))}
      </section>
      <section id="milo" className="section milo">
        <div className="wrap split">
          <div>
            <Title label="04 / Meet my AI">
              Don't just read about me.
              <br />
              <em>Ask SK Personal AI.</em>
            </Title>
            <p>
              Meet SK Personal AI, my official portfolio assistant. Ask about my
              technical skills, projects, research, certifications, experience,
              or career goals.
            </p>
            <button className="btn primary" onClick={ask}>
              Ask SK Personal AI <ArrowUpRight />
            </button>
          </div>
          <div className="miloArt">
            <button onClick={ask} aria-label="Open SK Personal AI">
              <Orb />
            </button>
            <p>SK Personal AI · Portfolio Assistant</p>
          </div>
        </div>
      </section>
    </>
  );
}

// Local SKFlow 2.0 results from evidence/v2/frameworks/summary.csv.
const runs = [
  ["SKFlow", 0.98095, 0.25009],
  ["SKFlow Intelligent", 0.98095, 0.27989],
  ["scikit-learn", 0.99206, 0.03493],
  ["FLAML", 0.96508, 0.41887],
  ["Optuna", 0.98413, 0.82281],
] as const;
function Benchmark() {
  const [metric, set] = useState<1 | 2>(1);
  return (
    <div className="frameworkDemo">
      <div className="row spread">
        <b>SKFlow DSML</b>
        <span>Wine · 2.0</span>
      </div>
      <div className="row">
        <button aria-pressed={metric === 1} onClick={() => set(1)}>
          Accuracy
        </button>
        <button aria-pressed={metric === 2} onClick={() => set(2)}>
          Run time
        </button>
      </div>
      <div aria-live="polite">
        {runs.map((r) => (
          <div className="run" key={r[0]}>
            <div className="row spread">
              {r[0]}
              <b>
                {metric === 1
                  ? (100 * r[1]).toFixed(2) + "%"
                  : r[2].toFixed(3) + " s"}
              </b>
            </div>
            <div>
              <i style={{ width: r[metric] * 100 + "%" }} />
            </div>
          </div>
        ))}
      </div>
      <span>
        Mean {metric === 1 ? "balanced accuracy" : "run time · 1 s scale"}{" "}
        across three 80/20 splits
      </span>
    </div>
  );
}
function CanvasBuilder() {
  const [x, set] = useState(56),
    [theme, choose] = useState(0);
  const colors = ["#a494ff", "#67ddcd", "#ffac75"];
  return (
    <div className="frameworkDemo builder">
      <div className="row spread">
        <b>SK Canvas</b>
        <span>Flutter preview</span>
      </div>
      <div className="canvasSample">
        <strong style={{ left: x + "px", background: colors[theme] }}>
          Start session
        </strong>
      </div>
      <label>
        Horizontal position · {x} px
        <input
          aria-label="Horizontal position"
          type="range"
          min="0"
          max="100"
          value={x}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <div className="row">
        {colors.map((color, i) => (
          <button
            key={color}
            onClick={() => choose(i)}
            aria-pressed={theme === i}
            aria-label={["Violet", "Mint", "Peach"][i]}
          >
            <i style={{ background: color }} />
          </button>
        ))}
      </div>
      <pre>
        {"Positioned(\n  left: " +
          x +
          ", top: 36,\n  child: Container(\n    color: Color(0xFF" +
          colors[theme].slice(1).toUpperCase() +
          '),\n    child: Text("Start session"),\n  ),\n)'}
      </pre>
    </div>
  );
}
