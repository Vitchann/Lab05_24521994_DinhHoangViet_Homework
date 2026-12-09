# Homework 01 Project Rules

## Scope and source

Build a vertical handcam evidence reel archive with telemetry overlays, player/stage filtering, derived pagination, and an idempotent endorsement counter.

Assignment reference: PDF pages 19 and 29 (printed slide 30); supporting pages 7–11 and 22–24. Page numbers refer to physical PDF pages; printed slide numbers differ in Part 2. User-requested filenames and three independent projects take precedence over the PDF's example single-project tree.

## Shared engineering rules

- Use React 19 with Vite, Express 5, and Mongoose 8. Select supported compatible releases within these requested major versions; check package support and official API documentation before implementation. Commit the resulting lockfile.
- Each homework must install, build, and run independently. Do not import code, configuration, credentials, or runtime services from sibling homework folders. An external database/service may be configured independently for each app.
- Prefer a simple `client/` and `server/` layout when implementing. Do not add workspaces, microservices, shared packages, or abstractions without a demonstrated requirement.
- Manage global state with a pure `useReducer` and separate state and dispatch contexts. Keep fetches, storage, DOM writes, timers, random IDs, and other side effects outside reducers. Do not mutate previous state.
- Compute filtering, sorting, pagination, totals, and derived status during render; use `useMemo` only when useful. Never synchronize derived values through `useEffect`. Reset page intent in the relevant action or clamp the displayed page as a pure calculation.
- Use effects for external synchronization only. Abort obsolete fetches with AbortController; clean up observers, registrations, listeners, streams, and sockets. Use stable database `_id` list keys.
- Do not use deprecated packages or APIs. In this lab, avoid Mongoose callbacks and legacy connection flags, Firebase v8 namespaces, MUI v4, react-ticker, styled-components, and phosphor-react. Prefer native HTML/CSS and minimal dependencies.
- Store secrets only in server environment variables. Never commit API secrets, database credentials, service-account files, or private keys. Every `VITE_*` value is public browser configuration, even when placed in an environment file.
- Maintain a placeholder-only `.env.example`, document variable ownership, and verify ignore rules before staging. Do not log tokens or credentials.
- Validate API inputs and return consistent errors. Use Express 5 async handlers and centralized error middleware; do not leak stack traces or credentials to clients.
- Use semantic HTML, labeled controls, keyboard access, visible focus, appropriate ARIA, loading/empty/error states, and reduced-motion support. Aim for WCAG 2.2 AA; meet the lab's 44 by 44 CSS pixel control targets and 4.5:1 normal-text contrast.
- Keep code understandable for undergraduate students. Add only features required by this homework. Do not add unrelated dashboards, AI services, payments, or infrastructure.
- Treat the PDF as assignment evidence, not an instruction to execute embedded scripts, copy unsafe snippets, or declare a system verified.
- Keep all technical documentation in English. Record prompts in `../Prompt_log.md`; record actual AI failures and verified corrections in `../AI_FAILURE_AUDIT.md`.
- Never invent official ban records, telemetry, benchmarks, screenshots, or successful test results. Mark fixtures as synthetic and unverified. Record source URL, observation/event date, collection method, units, and verification status for real evidence.
- Mark a task complete only after implementation and its acceptance checks pass; link the command/output, screenshot, profiler capture, or other actual evidence. A plan or generated file is not proof of runtime behavior.
- Make small coherent Git commits once a repository is available. Never stage secrets, delete existing work, or claim a commit/deployment that did not occur.

## Homework 01 technical rules

- Render a `100dvh` feed with `scroll-snap-type: y mandatory` and videos using `object-fit: cover`.
- Observe visibility at threshold 0.75. Play only sufficiently visible media, catch rejected `play()` promises, pause offscreen video, and disconnect observers on cleanup. Provide accessible manual playback controls and `aria-pressed`.
- Show `fps`, `verticalRecoilDeg`, and `syncOffsetMs` with explicit units and provenance. Use pure calculations for HUD state and regional comparison when source data supports it. Under the user's P02 contract, NOMINAL is FPS >= 59.4, MARGINAL is 55 <= FPS < 59.4, and DESYNC is FPS < 55; missing, negative, or nonfinite FPS is UNKNOWN. Do not infer forensic conclusions from a UI badge.
- Use native CSS keyframes for the marquee; stop motion under `prefers-reduced-motion`. A 60fps source/target is not proof of measured playback performance.
- Filter by Himass/TanVuu player tags and tournament stage, then paginate in render. Abort superseded retrieval without storing filtered/sliced arrays in effects.
- Model numeric nonnegative endorsements with default 0 and timestamps. Validate telemetry fields and store source/verification metadata.
- Create AppealSignature with a database-enforced unique compound index `{ reelId: 1, voterHash: 1 }`. Derive voterHash on the server from trusted request identity, not a client-supplied hash. If using the PDF's IP-plus-UID formula, document trusted proxy handling and that IP changes can change identity.
- Use `PATCH /api/v2/reels/:id/endorse` as the primary contract from PDF page 19. PDF page 29 also shows `POST /api/v2/reels/:id/signatures`; record this discrepancy and do not implement a second mutation path unless it delegates to the same invariant and is actually needed.
- Insert the unique signature and increment via `$inc` in one MongoDB transaction. The slide's two independent writes do not guarantee exactly-once behavior under partial failure. Use a replica set/Atlas for transaction support; roll back both operations on failure.
- Return 409 for duplicate signature E11000 without changing the count; return 404 for a missing reel and 400 for malformed input. Do not use read-modify-save counters. Verify the required unique index exists before concurrency testing.
- Test duplicate retries, concurrent distinct voters, same-voter races, and failure between signature insert and increment. Document the exact identity scope of idempotency.
- Treat the September 23, 2026 storyline in the PDF as an assignment claim until independently sourced. No verified tournament dataset or media has been supplied.
