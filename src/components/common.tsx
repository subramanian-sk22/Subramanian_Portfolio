"use client";
import { useEffect, useRef } from "react";
import { X, Mail } from "lucide-react";
import { github, profile } from "@/data/profile";
let scrollLocks = 0;
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    scrollLocks += 1;
    document.body.classList.add("scrollLock");
    return () => {
      scrollLocks = Math.max(0, scrollLocks - 1);
      if (scrollLocks === 0) document.body.classList.remove("scrollLock");
    };
  }, [active]);
}
export function Modal({
  title,
  close,
  children,
  cls = "",
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  cls?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useScrollLock(true);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={cls}
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modalBody">
        <div className="row spread modalHead">
          <strong>{title}</strong>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Brand({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className={"brandIcon " + name}
      style={{ maskImage: "url(/icons/" + name + ".svg)" }}
    />
  );
}
export function Socials() {
  return (
    <div className="socials row">
      <a className="icon" href={github} aria-label="GitHub">
        <Brand name="github" />
      </a>
      <a className="icon" href={profile.linkedin} aria-label="LinkedIn">
        <svg fill="currentColor" viewBox="0 0 24 24">
          <path d="M4 2a2.3 2.3 0 1 0 0 4.6A2.3 2.3 0 0 0 4 2M2 9h4v13H2zm8 0h4v2c3-4 8-3 8 3v8h-4v-7q0-4-2-3c-1 0-2 1-2 3v7h-4z" />
        </svg>
      </a>
      <a className="icon" href={"mailto:" + profile.email} aria-label="Email">
        <Mail />
      </a>
    </div>
  );
}
export function Title({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="sectionTitle">
      <span className="label">{label}</span>
      <h2>{children}</h2>
    </div>
  );
}
export function Logo() {
  return (
    <svg
      viewBox="0 0 84 44"
      width="62"
      height="36"
      fill="none"
      aria-hidden="true"
      className="logo"
    >
      <path
        d="M37 6H16L8 14l5 7h15l5 7-9 10H2M49 5 36 40M76 5 44 24M50 20l14 20"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinejoin="bevel"
      />
      <circle cx="78" cy="36" r="4.8" fill="#568bff" />
    </svg>
  );
}
export const ask = () => window.dispatchEvent(new Event("ask-sk-ai"));
export function Orb({ active = false }: { active?: boolean }) {
  return (
    <span className={"orb " + (active ? "active" : "")} aria-hidden="true">
      <span />
    </span>
  );
}
