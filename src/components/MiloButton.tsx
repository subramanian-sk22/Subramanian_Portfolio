"use client";
import { useEffect, useState } from "react";
import Assistant from "./Assistant";
export default function MiloButton() {
  const [open, set] = useState(false);
  useEffect(() => {
    const on = () => set(true);
    window.addEventListener("ask-sk-ai", on);
    return () => window.removeEventListener("ask-sk-ai", on);
  }, []);
  return open ? <Assistant close={() => set(false)} /> : null;
}
