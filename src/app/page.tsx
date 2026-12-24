import { existsSync } from "node:fs";
import Shell from "@/components/Shell";
import {
  About,
  Skills,
  Experience,
  Education,
  Credentials,
  Lab,
  Contact,
} from "@/components/Sections";
import { Work } from "@/components/Work";
export const metadata = { alternates: { canonical: "/" } };
export default function Home() {
  const videos = [
    "hero-mobile.mp4",
    "hero-desktop.webm",
    "hero-desktop.mp4",
  ].filter((f) => existsSync("public/videos/" + f));
  return (
    <Shell videos={videos}>
      <About />
      <Skills />
      <Work />
      <Experience />
      <Education />
      <Credentials />
      <Lab />
      <Contact />
    </Shell>
  );
}
