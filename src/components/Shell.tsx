"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ArrowUp,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Menu,
  X,
  Command,
  Terminal,
  Pause,
  Play,
  Globe2,
} from "lucide-react";
import { Logo, Socials, Orb, ask, useScrollLock } from "./common";
import { profile } from "@/data/profile";
const Tools = dynamic(() => import("./Tools"));
const Assistant = dynamic(() => import("./Assistant"));
const links = [
  ["home", "Home"],
  ["about", "About"],
  ["projects", "Work"],
  ["experience", "Experience"],
  ["contact", "Contact"],
];
function Clock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const date = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    const tick = () => setTime(date.format(new Date()).toUpperCase());
    tick();
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, []);
  return <span className="clock">{time} IST</span>;
}
function Portrait({ files, paused }: { files: string[]; paused: boolean }) {
  const [play, setPlay] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const n = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
      deviceMemory?: number;
    };
    const reduce =
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      n.connection?.saveData ||
      n.connection?.effectiveType?.includes("2g") ||
      (n.deviceMemory || 8) < 4;
    if (!reduce && files.length) setPlay(true);
    if (reduce) document.documentElement.dataset.lowMotion = "true";
  }, [files]);
  useEffect(() => {
    if (video.current) {
      if (paused) video.current.pause();
      else video.current.play().catch(() => setPlay(false));
    }
  }, [paused, play]);
  return (
    <div className="portrait">
      <span className="bigAI" aria-hidden="true">
        AI
      </span>
      {play ? (
        <video
          muted
          playsInline
          loop
          autoPlay
          ref={video}
          poster="/images/hero-poster.webp"
          onError={() => setPlay(false)}
          aria-label="Portrait of Subramanian K"
        >
          {files.map((f) => (
            <source
              key={f}
              src={"/videos/" + f}
              media={f.includes("mobile") ? "(max-width:740px)" : undefined}
              type={"video/" + f.split(".").pop()}
            />
          ))}
        </video>
      ) : (
        <img
          srcSet="/images/portrait-620.webp 620w, /images/portrait-900.webp 900w, /images/hero-poster.webp 1254w"
          sizes="(max-width:740px) 75vw, 63vw"
          src="/images/hero-poster.webp"
          fetchPriority="high"
          alt="Subramanian K in a navy suit under cyan binary light"
          width="1254"
          height="1254"
        />
      )}
      <div className="rim" />
      <div className="particles">
        {Array.from({ length: 24 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 43) % 97) + "%",
              top: ((i * 17) % 93) + "%",
              animationDelay: -i * 0.53 + "s",
            }}
          />
        ))}
      </div>
    </div>
  );
}
export default function Shell({
  children,
  videos,
}: {
  children: React.ReactNode;
  videos: string[];
}) {
  const [panel, setPanel] = useState(""),
    [menu, setMenu] = useState(false),
    [light, setLight] = useState(false),
    [sound, setSound] = useState(false),
    [pause, setPause] = useState(false),
    [role, setRole] = useState(0),
    [intro, setIntro] = useState(false),
    [active, setActive] = useState("home");
  const audio = useRef<AudioContext | null>(null),
    header = useRef<HTMLElement>(null);
  useScrollLock(intro || menu);
  function theme() {
    const next = light ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    setLight(!light);
    try {
      localStorage.theme = next;
    } catch {}
  }
  useEffect(() => {
    setLight(document.documentElement.dataset.theme === "light");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPause(reduced);
    try {
      if (!reduced && !location.hash && !sessionStorage.skIntro) {
        sessionStorage.skIntro = "1";
        setIntro(true);
      }
    } catch {}
    const open = () => setPanel("chat");
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMenu(false);
        setPanel("palette");
      }
      if (e.key === "Escape") {
        setIntro(false);
        setMenu(false);
      }
    };
    let last = window.scrollY;
    function scroll() {
      const y = window.scrollY;
      header.current?.classList.toggle("scrolled", y > 30);
      if (Math.abs(y - last) > 6 || y < 80) {
        header.current?.classList.toggle("hide", y > last && y > 120);
        last = y;
      }
      setActive(
        links.findLast(
          ([id]) =>
            (document.getElementById(id)?.getBoundingClientRect().top ?? 999) <
            innerHeight * 0.4,
        )?.[0] || "home",
      );
    }
    scroll();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("seen");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0, rootMargin: "0px 0px -3%" },
    );
    document
      .querySelectorAll(".sectionTitle,.showcase,.timeline,.wordmark")
      .forEach((el) => {
        el.classList.add("reveal");
        io.observe(el);
      });
    window.addEventListener("ask-sk-ai", open);
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("ask-sk-ai", open);
      window.removeEventListener("keydown", key);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  useEffect(() => {
    if (!intro) return;
    document.body.classList.add("introActive");
    const timer = window.setTimeout(() => setIntro(false), 2500);
    return () => {
      clearTimeout(timer);
      document.body.classList.remove("introActive");
    };
  }, [intro]);
  useEffect(() => {
    function onAnchorClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (document.body.classList.contains("scrollLock")) return;
      const anchor = (e.target as Element | null)?.closest<HTMLAnchorElement>(
        'a[href^="#"]',
      );
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.length < 2) return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      if (location.hash !== href) history.pushState(null, "", href);
      target.scrollIntoView({ behavior: pause ? "auto" : "smooth" });
    }
    document.addEventListener("click", onAnchorClick);
    return () => document.removeEventListener("click", onAnchorClick);
  }, [pause]);
  useEffect(() => {
    if (!pause && !intro) {
      const t = setInterval(
        () => setRole((i) => (i + 1) % profile.roles.length),
        4400,
      );
      return () => clearInterval(t);
    }
  }, [pause, intro]);
  useEffect(() => {
    if (!sound) return;
    function ping(e: MouseEvent) {
      if (!(e.target as Element)?.closest("a,button,summary")) return;
      const c = (audio.current ??= new AudioContext()),
        g = c.createGain(),
        osc = c.createOscillator();
      osc.frequency.value = 570;
      g.gain.value = 0.035;
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.095);
      osc.connect(g).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.1);
    }
    document.addEventListener("click", ping);
    return () => document.removeEventListener("click", ping);
  }, [sound]);
  useEffect(() => {
    if (pause || !matchMedia("(hover:hover) and (pointer:fine)").matches)
      return;
    const hover = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>(".btn");
      if (!btn) return;
      const b = btn.getBoundingClientRect();
      btn.style.translate =
        (e.clientX - b.left - b.width / 2) * 0.07 +
        "px " +
        (e.clientY - b.top - b.height / 2) * 0.12 +
        "px";
    };
    const reset = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>(".btn");
      if (btn) btn.style.translate = "";
    };
    document.addEventListener("pointermove", hover);
    document.addEventListener("pointerout", reset);
    return () => {
      document.removeEventListener("pointermove", hover);
      document.removeEventListener("pointerout", reset);
    };
  }, [pause]);
  function tool(name: string) {
    setMenu(false);
    setPanel(name);
  }
  const switcher = (
    <button className="icon" onClick={theme} aria-label="Toggle theme">
      {light ? <Moon /> : <Sun />}
    </button>
  );
  const nav = (
    <>
      {links.map(([id, name]) => (
        <a
          key={id}
          href={"#" + id}
          aria-current={active === id ? "location" : undefined}
          onClick={() => setMenu(false)}
        >
          {name}
        </a>
      ))}
    </>
  );
  return (
    <div className={pause ? "paused" : ""}>
      {intro && (
        <div
          className="intro"
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget && e.animationName === "exit")
              setIntro(false);
          }}
        >
          <div>
            <Logo />
            <div className="loader" />
            <b>SUBRAMANIAN K</b>
            <p>Initializing experience...</p>
          </div>
          <button className="btn" autoFocus onClick={() => setIntro(false)}>
            Skip intro <ArrowRight />
          </button>
        </div>
      )}
      <div inert={intro}>
        <a className="skip" href="#home">
          Skip to content
        </a>
        <header ref={header} className={menu ? "expanded" : ""}>
          <div className="wrap row spread navbar">
            <a
              href="#home"
              aria-label="Subramanian K home"
              onClick={() => setMenu(false)}
            >
              <Logo />
            </a>
            <nav>{nav}</nav>
            <div className="row controls">
              {switcher}
              <button
                className="icon"
                aria-label={sound ? "Mute sound" : "Enable sound"}
                aria-pressed={sound}
                onClick={() => setSound(!sound)}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
              <button className="resumeBtn row" onClick={() => tool("resume")}>
                Resume <ArrowUpRight />
              </button>
              <a
                className="btn talk"
                href="#contact"
                onClick={() => setMenu(false)}
              >
                Let's Talk <ArrowUpRight />
              </a>
              <button
                className="icon mobile"
                aria-expanded={menu}
                aria-label={menu ? "Close menu" : "Open menu"}
                onClick={() => setMenu(!menu)}
              >
                {menu ? <X /> : <Menu />}
              </button>
            </div>
          </div>
          {menu && (
            <div className="mobileNav">
              {nav}
              <button onClick={() => tool("resume")}>Resume ↗</button>
              <Link href="/recruiter">Recruiter View</Link>
              <button onClick={() => tool("palette")}>Commands ⌘K</button>
            </div>
          )}
        </header>
        <main inert={menu}>
          <section
            id="home"
            className="hero"
            onPointerMove={(e) => {
              if (pause || e.pointerType !== "mouse") return;
              const st = e.currentTarget.style;
              st.setProperty(
                "--dx",
                (e.clientX / innerWidth - 0.5) * 27 + "px",
              );
              st.setProperty(
                "--dy",
                (e.clientY / innerHeight - 0.5) * 22 + "px",
              );
            }}
          >
            <Portrait files={videos} paused={pause} />
            <div className="wrap heroGrid">
              <div className="heroCopy">
                <span className="available">
                  <i />
                  Open to opportunities
                </span>
                <h1>
                  Hi, I'm
                  <br />
                  <span>
                    Subramanian K<span className="dot">.</span>
                  </span>
                </h1>
                <div className="role">
                  <span key={role}>{profile.roles[role]}</span>
                </div>
                <p>{profile.intro}</p>
                <div className="row buttons">
                  <a className="btn primary" href="#projects">
                    Explore My Work <ArrowUpRight />
                  </a>
                  <a className="btn" href={profile.resume} download>
                    Download Resume <ArrowDown />
                  </a>
                </div>
                <button className="ask row" onClick={ask}>
                  <Orb />
                  Ask SK Personal AI <ArrowRight />
                </button>
              </div>
              <button
                className="icon motion"
                onClick={() => setPause(!pause)}
                aria-label={pause ? "Play motion" : "Pause motion"}
              >
                {pause ? <Play /> : <Pause />}
              </button>
            </div>
            <div className="heroFoot wrap row spread">
              <Socials />
              <a href="#about" className="scroll row">
                <span />
                Scroll to explore
              </a>
              <div className="local">
                <Globe2 />
                Tamil Nadu, India <Clock />
              </div>
            </div>
          </section>
          <div className="utility wrap row spread">
            <Link href="/recruiter" className="row">
              Recruiter View <ArrowUpRight />
            </Link>
            <div className="row">
              <button className="row" onClick={() => tool("terminal")}>
                <Terminal />
                Developer mode
              </button>
              <button className="row" onClick={() => tool("palette")}>
                <Command />K
              </button>
            </div>
          </div>
          {children}
        </main>
        <footer className="wrap" inert={menu}>
          <div className="wordmark">
            SUBRAMANIAN<span>.</span>
          </div>
          <div className="row spread">
            <a href="#home" className="row">
              Back to top <ArrowUp />
            </a>
            <Socials />
            <a href={profile.resume} download>
              Download resume ↓
            </a>
            {switcher}
            <Clock />
          </div>
          <div className="row spread">
            <p>
              Designed and developed by Subramanian K.
              <br />
              Built with curiosity, creativity and code.
            </p>
            <p>
              © {new Date().getFullYear()} Subramanian K. All rights reserved.
            </p>
          </div>
        </footer>
        {!menu && !panel && (
          <button
            className="fab"
            aria-label="Ask SK Personal AI"
            onClick={ask}
          >
            <Orb />
            <i className="fabDot" aria-hidden="true" />
          </button>
        )}
        {panel === "chat" ? (
          <Assistant close={() => setPanel("")} />
        ) : panel ? (
          <Tools panel={panel} set={setPanel} theme={theme} />
        ) : null}
      </div>
    </div>
  );
}
