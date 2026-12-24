"use client";
import { useEffect, useRef, useState } from "react";
import { Orb } from "./common";

// Local microphone amplitude only. No recording or network requests.
export default function VoiceMeter() {
  const [active, set] = useState(false),
    [error, fail] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    let cancelled = false,
      raf = 0,
      stream: MediaStream | undefined,
      ctx: AudioContext | undefined;
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const buffer = new Uint8Array(analyser.frequencyBinCount);
        const el = ref.current!;
        function draw() {
          analyser.getByteFrequencyData(buffer);
          el.style.setProperty("--volume", String(Math.max(...buffer) / 255));
          el.querySelectorAll("i").forEach((bar, i) => {
            bar.style.height = Math.max(5, buffer[i * 2] / 2.55) + "%";
          });
          raf = requestAnimationFrame(draw);
        }
        draw();
      } catch {
        fail(true);
        set(false);
      }
    }
    start();
    const stop = () => set(false);
    document.addEventListener("visibilitychange", stop);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
    });
    io.observe(ref.current!);
    return () => {
      cancelled = true;
      io.disconnect();
      document.removeEventListener("visibilitychange", stop);
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close();
    };
  }, [active]);
  return (
    <div className={active ? "meter live" : "meter"} ref={ref}>
      <Orb />
      <div className="wave">
        {Array.from({ length: 29 }, (_, i) => (
          <i key={i} style={{ animationDelay: -i * 0.21 + "s" }} />
        ))}
      </div>
      <button
        aria-pressed={active}
        onClick={() => {
          fail(false);
          set(!active);
        }}
      >
        {active ? "Stop microphone" : "Try mic visualizer"}
      </button>
      {error && <p role="status">Microphone unavailable</p>}
    </div>
  );
}
