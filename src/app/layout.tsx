import { profile, github } from "@/data/profile";
import "./globals.css";
const base = new URL(
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4173",
);
const title = "Subramanian K | AI Engineer & Full-Stack Developer";
const description =
  "Explore the portfolio of Subramanian K, an AI and Data Science engineering student building intelligent applications, AI assistants, mobile platforms and full-stack software.";
export const metadata = {
  metadataBase: base,
  title,
  description,
  keywords:
    "Subramanian K, AI Engineer, Full Stack Developer, Machine Learning Engineer, Generative AI Developer, Flutter Developer, Python Developer, Cloud Computing, AI Agents, Artificial Intelligence, Data Science, Tamil Nadu Developer",
  openGraph: { title, description, images: ["/images/hero-poster.webp"] },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/images/hero-poster.webp"],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.theme||'dark'}catch{}",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: profile.name,
              url: base,
              jobTitle: "AI Engineer",
              email: profile.email,
              image: new URL("/images/portrait.webp", base),
              sameAs: [github, profile.linkedin],
              knowsAbout: profile.roles,
            }),
          }}
        />
        {children}
      </body>
    </html>
  );
}
