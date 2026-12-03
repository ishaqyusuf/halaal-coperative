# Web first-load JavaScript · 3 December 2026

The marketing browser loads Sentry only when the existing environment and DSN policy enables it. Both error boundaries share the initialization promise. Server and edge reporting retain their existing entry points. Sign-in now imports slug normalization independently of the sign-up schema and phone metadata.

Both web apps load the toast renderer when the shared store first has a toast. Its external-store subscription also observes notifications published while the renderer loads. The two sign-up country triggers share a searchable list chunk. Hover or focus starts the import and direct activation loads it on demand. A failed speculative import can be requested again on activation.

## Browser measurements

Baseline was main at `1a8f1587`. Both revisions used Next.js 16.5.0, production Turbopack builds with TypeScript, the local Halaalvest environment profile, Bun 1.3.9 and Node 25.4.0 on the same Mac. Marketing ran on loopback port 4751 and Dashboard on 4752. The homepage and pricing prerendered in both builds. Marketing sign-up and both sign-in pages rendered on request.

Five round-robin visits per route used headless Chrome 158.0.8127.109 at 1365 × 900. Each navigation used a fresh isolated context, disabled network cache, blocked service workers and no CPU or network throttling. The local production servers stayed up within each phase. All 40 navigations returned HTTP 200.

JS is the sum of the gzip level 9 sizes of distinct, successfully requested, same-origin external script paths ending in .js through 1.5 seconds after load and before interaction. This includes automatically fetched scripts, excludes HTML, inline scripts, RSC data, fonts and images, and measures normalized asset size independently of HTTP transfer encoding. Each route's sum was identical across its five runs. One KiB is 1,024 bytes. LCP uses the last buffered largest-contentful-paint entry observed in that window. Values in parentheses are all five samples in run order.

| Route | Initial JS before → after (KiB) | Median LCP before (ms) | Median LCP after (ms) |
| --- | ---: | ---: | ---: |
| Marketing / | 330.4 → 235.2 | 88 (1404, 108, 76, 88, 80) | 92 (1624, 92, 92, 72, 112) |
| Marketing /signup | 475.4 → 370.1 | 68 (592, 92, 56, 68, 60) | 96 (468, 100, 52, 72, 96) |
| Marketing /login | 432.8 → 282.4 | 44 (256, 44, 32, 60, 44) | 48 (248, 44, 48, 76, 44) |
| Dashboard /login | 248.4 → 234.1 | 64 (88, 56, 48, 64, 64) | 72 (84, 72, 68, 60, 96) |

Median LCP increased on all four routes. The first visit in each phase was slower on most routes. The shared machine, loopback transport, disabled client telemetry and signed-out sessions limit interpretation for hosted users. These results establish a byte reduction. Field LCP and authenticated LCP are unmeasured.

## Build inventory

Across the build's nonempty first-load chunk lists, Marketing onboarding was largest at 466.0 → 371.3 KiB. Dashboard finance loan settings, migration settings and the member-specific migration route tied at 523.6 → 499.8 KiB each. The imports settings group was 485.8 → 470.5 KiB. These totals use unique paths from Next's route-bundle-stats.json and the same gzip settings. Actual browser requests can include additional scripts.

Baseline emitted chunks identified by package signatures included 92.9 KiB for a mixed libphonenumber-js metadata and Zod chunk on Marketing sign-in and sign-up, 87.0 KiB for a Sentry-containing chunk across all sampled Marketing routes, and 71.4 KiB for React DOM on both apps. Dashboard also emitted a 187.2 KiB Sentry/Zod-containing chunk, 155.4 KiB for the SheetJS-containing spreadsheet chunk and 42.6 KiB for a motion-containing chunk. Those three did not load on Dashboard sign-in. Sizes are per compressed chunk and include co-bundled modules.

## Verification and release

- Both web builds passed their production compile, TypeScript and page generation stages. ESLint passed for the changed files.
- In three fresh Chrome contexts, direct activation without prior focus or hover, pointer hover followed by click, and keyboard Tab followed by Enter all opened the country search. The list chunk was absent before intent and fetched once per context. Both prefetched cases completed that request before opening. Search received focus, Nigeria selected successfully, and the phone search selected Ghana by calling code using the already-loaded chunk. A browser-intercepted sign-up error displayed the first toast. No sign-up email was requested from the server.
- A mocked enabled browser Sentry client initialized once for concurrent requests. The disabled configuration initialized zero times.
- 55 focused tests passed. The wider Marketing, notifications-react and observability run had 129 passes and one failure. The sign-up API test assumes draft policies while the source publishes Terms and Privacy. It expected 412 and got 500 in the full run. In isolation both the candidate and the original sign-up flow loaded from the baseline commit returned 409 for the same test.
- Production release is pending for halaalvest-dashboard and halaal-vest-marketing. The component release tool pushes local main and creates a detached linked worktree for a dirty Production checkout. The two pre-existing next-env.d.ts edits and untracked android entry were preserved. Local main already contained four unreleased commits for API/database, owner sign-up, Android and Next.js. A scoped web push would include that history. No release tag or deployment was advanced.
