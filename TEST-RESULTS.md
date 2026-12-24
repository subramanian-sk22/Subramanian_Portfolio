# Portfolio verification · 18 December 2026

The production server was tested on 127.0.0.1 using a local Next.js build. TypeScript, ESLint and the production build passed. The six case studies, recruiter page, sitemap and robots files were generated successfully. Chat, form handling and GitHub data use server routes.

## Mobile Lighthouse

| Metric | Target | Local result |
| --- | --- | --- |
| Performance | 90+ | 99 |
| Accessibility | 95+ | 100 |
| Best practices | 95+ | 100 |
| SEO | 95+ | 100 |
| Largest Contentful Paint | Under 2.5 seconds | 2.0 seconds |
| Cumulative Layout Shift | Below 0.1 | 0.002 |
| Total blocking time | — | 10 ms |
| Field Interaction to Next Paint | Under 200 ms | No field data |

A separate Chrome Event Timing run measured 12 scripted interactions. The longest observed duration was 48 ms. This is a local sample. Real-user INP and hosted load times require measurements after launch. Lighthouse results can vary with hardware, caching, throttling and network conditions.

## Browser checks

Across the final suite and a rerun of the expanded interaction test, 16 checks passed on Chrome and Playwright WebKit. Two Chrome-specific checks were skipped on WebKit. The expanded test initially followed the next collapsed panel when the current one opened. After correcting that selector it passed. Chrome axe-core checks found no violations in the tested WCAG A/AA rules on the main page in both themes. Manual assistive-technology testing remains outstanding.

- Layouts at 320, 375, 390, 430, 768, 1024, 1440 and 1920 pixels fit without horizontal page overflow. The contribution calendar scrolls within its own region.
- Intro skip and session persistence, motion controls, mobile navigation, light theme, command palette, simulated terminal, skills, expanding content, project filters, project previews, case studies, architecture steps, and recruiter view were exercised.
- The résumé opens with page selection, zoom, full screen and PDF download. Chrome print output was corrected and checked for two pages. The source in Downloads was left intact. The public PDF has the corrected Gmail address and no telephone link or printed number.
- All six certificate previews opened with local PDFs and HTTPS verification destinations extracted from QR codes or PDF annotations. External credential pages were not independently authenticated. The older résumé retains its original credential wording. The gallery uses the source documents to distinguish professional credentials from training.
- Live GitHub data returned 18 public repositories, 370 calendar days and no recent public events during testing. The contribution calendar and public events stream cover different periods.
- MILO's suggested questions, local fallback, streaming UI and clear action were checked. A synthetic audio source drove the microphone visualization. Real microphone input, browser speech recognition, speech synthesis quality and live Gemini output remain device- or credential-dependent.
- Invalid submissions, loading, email-app fallback and simulated provider delivery confirmation were exercised. No live email was sent. The production mail and AI integrations require server credentials.
- The portrait uses the selected image with lighting, particles and motion controls. No generated portrait film was supplied or sent to an external service. The optional video paths have no current media to play. Project visualizations are illustrative interactions rather than captured app screens.

## Browser limitations

Native Safari automation is disabled in the local Safari settings. WebKit passed the cross-browser suite. Firefox could not launch a usable profile on this Mac. A second Playwright Firefox build also failed during startup with macOS sandbox and compositor errors. No browser security settings were changed. Firefox, native Safari and physical-device checks remain outstanding.

## Framework update · 23 December 2026

The portfolio now has eight project pages, led by SKFlow DSML and SK Canvas ZK Studios. The public GitHub snapshot lists 20 repositories. TypeScript, lint and the production build passed. The Chrome and WebKit suite passed 17 checks on the first run, with two Chrome-only checks skipped under WebKit. One test reused slider state across widths. Both framework tests passed on rerun after isolating each viewport. They cover the two demos at 320, 390 and 1440 pixels, recruiter order and local MILO answers. The Lighthouse figures above are from the previous build.

## Dashboard removal

The homepage now goes directly from certifications to the lab. The profile and project links remain. Type checking, lint, production build and four targeted Chrome and WebKit checks passed.
