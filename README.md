# Subramanian K · Engineering portfolio

This is a Next.js App Router project built with TypeScript, React and CSS. It includes eight project pages, a recruiter view, **SK Personal AI** (a context-aware Hybrid portfolio assistant), three server endpoints and browser tests. Run it as a Next.js application with a Node server. The API routes need a server runtime.

## Run locally

Use Node 24 LTS or a compatible newer version and npm. Development and verification here used Node 26.0.0. In a fresh copy run

```sh
npm ci
npm run dev -- --hostname 127.0.0.1 --port 4173
```

Visit [the homepage](http://127.0.0.1:4173), [selected work](http://127.0.0.1:4173/#projects), [certificates](http://127.0.0.1:4173/#certifications) or [recruiter view](http://127.0.0.1:4173/recruiter). Use Cmd+K or Ctrl+K for commands. The utility row below the hero includes recruiter and terminal shortcuts. Use Escape to dismiss dialogs. Clear the tab's session storage to replay the introduction. With reduced motion enabled the introduction is skipped.

For the production preview, stop the development process before building in the same folder. Use an available port if another copy is already running.

```sh
npm run check
npm run lint
npm run build
npm run start -- --hostname 127.0.0.1 --port 4173
```

## Configuration

Copy `.env.example` to `.env.local` for local customization. Keep secrets out of Git, public files, and `NEXT_PUBLIC_` variables. No API key is required for the portfolio, GitHub public data, recruiter view, or **SK Personal AI** in Local/Fallback mode.

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Set to the final HTTPS origin before building. Canonical links, social metadata, sitemap, robots and same-origin checks use this. |
| `GITHUB_TOKEN` | Optional server token for higher GitHub request limits. Public access suffices. |
| `AI_ASSISTANT_MODE` | `hybrid` (default), `local`, or `ai`. Controls whether `/api/chat` uses local knowledge, an LLM, or both. |
| `AI_PROVIDER` | `gemini` (default) or `openai` (any OpenAI-compatible Chat Completions endpoint). |
| `GEMINI_API_KEY` | Optional server credential enabling Gemini responses for SK Personal AI. Leave empty for Local Mode. |
| `GEMINI_MODEL` | Model name for Gemini (default `gemini-2.5-flash`). |
| `AI_API_KEY` | Optional override server API key (used by `openai` or `gemini`). |
| `AI_BASE_URL` | Optional HTTPS base URL (or localhost HTTP for local Ollama) for OpenAI-compatible providers. |
| `AI_MODEL` | Optional override model ID. |
| `AI_MAX_OUTPUT_TOKENS` | Output token cap (default `700`). |
| `AI_REQUEST_TIMEOUT_MS` | Provider timeout in milliseconds (default `12000`). |
| `AI_RATE_LIMIT_PER_MIN` | Per-client chat request limit per minute (default `20`). |
| `AI_MAX_LLM_CALLS_PER_HOUR` | Global in-memory hourly LLM call cap (default `120`). |
| `ALLOWED_ORIGINS` | Optional comma-separated origins allowed for CORS on `/api/chat` (same-origin allowed automatically). |
| `RESEND_API_KEY` | Optional server credential to submit contact messages and retrieve delivery status from Resend. |
| `CONTACT_FROM` | Sender address on a verified Resend domain. The recipient remains the address in the profile. |

## SK Personal AI architecture

- **Knowledge base (`src/data/portfolio-kb.ts`, `src/data/assistant-profile.json`):** Assembled directly from the verified portfolio data (`profile.ts`, `projects.ts`, `skills.ts`, `certifications.ts`, `github.json`) with a verified URL allowlist so portfolio updates never require rewriting the system prompt.
- **Hybrid routing (`src/lib/assistant/`):** Pre-LLM security & relevance checks reject prompt injections and off-topic questions before any LLM call. Simple queries resolve locally with zero token usage; complex or Tamil queries route to the configured provider in `hybrid` mode and automatically fall back to local mode when keys are missing or upstream fails.
- **Structured contract (`src/app/api/chat/route.ts`):** Supports streaming NDJSON (`application/x-ndjson`, emitting `meta`, `delta`, and `done`) and non-streaming JSON (`stream: false` or `Accept: application/json`). Every response validates `{ answer, intent, isRelevant, suggestions[4], sources[] }` with deduplicated, clickable follow-up recommendations.
- **Security:** Server-side API proxy only, strict CORS origin checking, per-IP rate limiting + hourly LLM budget cap, request size & conversation limits, input sanitization, prompt injection detection (English & Tamil), output secret redaction, safe React Markdown rendering (no `dangerouslySetInnerHTML`), and privacy-conscious structured logs (no message text, IP addresses, or secrets logged).
- **UI (`src/components/Assistant.tsx`, `src/components/ChatMarkdown.tsx`):** Shows four fresh follow-up chips directly beneath the latest completed response, supports multi-turn conversation context, copy, regenerate, stop streaming, new conversation, smart navigation pills, voice input/output (browser-dependent), scroll-to-latest pill, mobile responsiveness, and keyboard accessibility.

If Resend is unavailable the visitor can open a populated draft in their email app. An accepted API request triggers status polling. Success appears only when Resend reports delivery, an open or a click. Pending delivery stays unconfirmed. The form includes input limits, a hidden honeypot, an elapsed-time check and per-process rate limits. At scale use a trusted reverse proxy, enforce limits at the edge and replace in-memory counters with a shared store.

The portfolio links directly to GitHub profiles and repositories. The standalone GitHub endpoint fetches public REST repositories and event data, plus the public contribution calendar. It caches results for 15 minutes and uses dated snapshots in `src/data/github.json` and `calendar.json` if upstream requests fail.

## Content and media

- Edit `src/data/profile.ts`, `projects.ts`, `skills.ts`, `certifications.ts`, and `assistant-profile.json` for personal content, experience, skills, project diagrams, and assistant training notes. SKFlow DSML, SK Canvas ZK Studios and Hushh have confirmed source URLs. Other links are intentionally omitted.
- The homepage uses the selected navy suit photograph. For a replacement, provide `public/images/hero-poster.webp`, `portrait-900.webp`, `portrait-620.webp` and `portrait.webp`.
- Replace `public/resume/Subramanian_K.pdf` and its two rendered `1.webp` and `2.webp` page previews together.
- Original certificates and previews live in `public/certificates`. Fonts are served locally with their licenses in `public/fonts`.

## Deploy

Use a private source repository or the source archive. Import the project into Vercel as Next.js, choose its root folder, set `NEXT_PUBLIC_SITE_URL` and desired server-only environment variables (`AI_ASSISTANT_MODE`, `AI_PROVIDER`, `GEMINI_API_KEY`, etc.), then build with `npm run build`. A Node host can instead run `npm run start -- --hostname 0.0.0.0 --port 3000` behind an HTTPS reverse proxy (ensure `X-Accel-Buffering: no` is respected for NDJSON streaming). Exclude `.env.local`, `outputs` and `test-results`. Before launch verify the configured AI model, contact delivery with a controlled recipient, and all public documents.

## Tests

With Chrome installed and the local production server running, use

```sh
npm run check
npm run lint
npm run build
npm test -- --project=chrome --project=webkit
node tests/timing.mjs
```

`TEST_URL` can change the browser test origin. See `TEST-RESULTS.md` for baseline measurements.
