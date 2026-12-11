# Homework 01: Telemetry Reels Platform

Build a vertical handcam evidence reel archive with telemetry overlays, player/stage filtering, derived pagination, and an idempotent endorsement counter.

## Current status

The React 19 / Vite frontend in `client/` connects to the Express 5 / Mongoose 8 backend in `server/`. It includes a dashboard, dark/light theme, player/stage filters, derived pagination, vertical reels, FPS-based telemetry HUD, and server-confirmed endorsements. Verification passed: 12 React tests, 6 Chrome end-to-end tests, and 22 backend tests on real MongoDB. See [frontend evidence](client/TEST_RESULTS.md) and [backend evidence](server/TEST_RESULTS.md). Verified real footage, production authentication, and deployment remain BLOCKED pending source material/configuration; no hosted URL is claimed.

## Project documents

- [Project rules](project_rule.md): architecture, constraints, and homework-specific contracts.
- [Task decomposition](task_decomposition.md): implementation order, dependencies, and acceptance criteria.
- [Environment template](.env.example): planned public/server variables; contains no real credentials.
- [Prompt log](../Prompt_log.md) and [AI failure audit](../AI_FAILURE_AUDIT.md): shared governance records with homework-specific entries.

## Assignment source

PDF pages 19 and 29 (printed slide 30); supporting pages 7–11 and 22–24. Local reference: `C:/Users/LENOVO/Downloads/Lab 5 Web.pdf`. This external source is not copied into the repository. Assignment claims are not independently verified facts. Follow the user's requested folder and document names instead of copying the slide's single-project repository tree.

## Backend setup

Use Node.js 22.12+ or 24 (tested: 24.18.0, npm 11.16.0) for the full application. The backend and client run independently of homework02 and homework03.

From Lab05 in PowerShell:

```powershell
cd homework01/server
npm.cmd ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Edit `server/.env`: set MONGODB_URI, CLIENT_ORIGIN, and DEMO_IDENTITY_SECRET to the generated value. For the frontend commands below, set `CLIENT_ORIGIN=http://127.0.0.1:5173` exactly. Keep DEMO_IDENTITY_ENABLED=true only for local development. The placeholder secret is intentionally rejected. `.env` is ignored by the root `.gitignore`; examples and lockfiles are versioned. The server reads `server/.env` when started from `server/`; the browser receives only public client configuration.

Configure a MongoDB replica set or Atlas deployment before seeding. Use a standard `mongodb://` URI with explicit hosts; `mongodb+srv://` and `timeoutMS` are blocked by the driver policy below. For Atlas, obtain the standard connection format with all required TLS, authentication, and replica-set options from your cluster; never commit credentials.

Optional local Docker setup, if Docker Desktop is running:

```powershell
docker run -d --name lab05-hw01-mongo -p 127.0.0.1:27017:27017 mongo:8 --replSet rs0 --bind_ip_all
docker exec lab05-hw01-mongo mongosh --quiet --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"127.0.0.1:27017"}]})'
```

Wait until the member becomes PRIMARY. The local example URI is `mongodb://127.0.0.1:27017/lab05_hw01?replicaSet=rs0`. This loopback-only development database has no authentication; do not expose it publicly. The Docker instructions were not executed in this session because its daemon was unavailable. Automated integration tests instead started real temporary MongoDB processes successfully.

```powershell
npm.cmd run seed
npm.cmd start
# For development reload instead:
# npm.cmd run dev
```

The API listens on port 3001 by default. Startup awaits actual index creation. A standalone MongoDB supports reads but endorsement attempts return 503; there is no unsafe two-write fallback. Startup connection errors fail without printing the credential-bearing URI.

## API contract

| Method and path | Result |
| --- | --- |
| GET /api/v2/reels | `{ items, total, page, limit, totalPages }`; exact `player` and `tournamentStage` filters; page defaults to 1, limit to 20 (maximum 100). Unknown/repeated/invalid query parameters return 400. Empty results have zero totalPages. |
| GET /api/v2/reels/:id | Evidence reel with timestamps and verificationStatus. |
| GET /api/v2/reels/:id/telemetry | reelId, fps, verticalRecoilDeg, syncOffsetMs, units, sourceUrl, verificationStatus, updatedAt. |
| PATCH /api/v2/reels/:id/endorse | No body fields; returns updated reel with status 200. |
| POST /api/v2/reels/:id/signatures | Optional alias using the same controller and endorsement service, with the same status/error contract. |

ID routes return 400 for malformed ObjectIds and 404 for absent reels. Duplicate signatures return 409. Missing/tampered demo identity returns 401; a disallowed write Origin returns 403. Unconfigured identity or unsupported transactions returns 503. Errors are JSON `{ error }` without internal stack traces. Reads are public; this backend does not include an upload/create-reel endpoint.

EvidenceReel validates required title/description, Himass/TanVuu player values, stage, finite numeric metrics, and numeric nonnegative integer endorsements (default 0). videoUrl and sourceUrl permit HTTP(S) URLs or null, so synthetic fixtures need no invented links. Verified records require both URLs; the label alone is not proof that a source is trustworthy. AppealSignature stores reelId, a server-derived hash, timestamps, and a database-enforced unique compound index.

## Demo identity and transaction boundary

First read GET /api/v2/reels to receive an HttpOnly, SameSite=Strict signed cookie. The client uses `credentials: 'include'` on reads and writes. Each distinct cookie identity may endorse a reel once. The server generates the random identifier and derives voterHash using HMAC-SHA256 with a domain-separated server secret. Request body UID/hash fields are rejected.

This is NOT authenticated personhood: deleting cookies, using another browser, or obtaining a new cookie creates a new demo voter. Copied cookies can be replayed, and server secret rotation changes identity. Expiration is a browser retention limit, not a server-side session-revocation system. Do not use this mechanism for a real petition. Production explicitly refuses demo mode; real authentication must be implemented before production endorsements.

The service creates AppealSignature and performs `$inc` in the same session/transaction. Missing reels or counter failures roll back the insert. The unique index arbitrates concurrent duplicates; E11000 becomes 409. There is no read-modify-save counter. Driver transaction retries handle transient conflicts without adding an application-level duplicate increment path.

Example local request flow (replace REEL_ID with a returned ID):

```powershell
New-Item -ItemType Directory -Force .cache | Out-Null
curl.exe -c .cache/demo-cookies.txt http://localhost:3001/api/v2/reels
curl.exe -b .cache/demo-cookies.txt -X PATCH http://localhost:3001/api/v2/reels/REEL_ID/endorse
# Repeating the PATCH with the same cookie returns 409.
```

## Simulated seed data

`scripts/demoReels.js` contains three clearly labeled simulated Himass/TanVuu fixtures in simulated stages. Metrics are invented solely for software tests, not measured esports evidence. videoUrl/sourceUrl are null. No official source, ban event, real footage, or forensic conclusion is claimed. The seed uses insert-only upserts, preserves existing counters/documents, and is repeatable sequentially; do not run simultaneous seed processes. No reset/delete operation is provided.

## Testing

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run test:integration
# Or run all three checks:
npm.cmd run test:all
npm.cmd ls mongodb
npm.cmd audit --omit=dev
```

Unit tests need no database. Integration tests download a real MongoDB binary as needed and start a one-member replica set plus a standalone process. Network/process permissions and available loopback ports are required. Binary data is cached under ignored `server/.cache/`. Tests fail rather than report success if MongoDB cannot start.

Optionally set TEST_MONGODB_URI to an explicitly hosted `mongodb://` replica-set URI. Tests use and delete only a randomly named `hw01_test_*` database, never its URI-selected database. The standalone-rejection check still requires a local test binary. Tests run serially and verify persisted counter/signature totals after concurrency and injected failure, as well as the actual server entrypoint and seed CLI. See [recorded results](server/TEST_RESULTS.md).

## Dependency security constraint

Mongoose 8.24.13 is retained as required. Its MongoDB dependency is explicitly overridden to 6.22.0 to address the [timeout reply advisory](https://github.com/advisories/GHSA-77w5-j825-v4qm). The [SRV advisory](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) has a full package fix only in driver 7.8.0; its documented workaround is explicit `mongodb://` hosts. Configuration enforces that workaround, rejects timeoutMS, and tests both restrictions. npm audit still reports two critical affected dependency entries (mongodb and mongoose) for the remaining SRV advisory; the dependency audit is not clean. Do not remove the URI restriction without revisiting compatibility/security.

## Source organization and remaining work

`server/src/` contains config, models, routes, controllers, services, and middleware. `app.js` builds the Express app without opening a database; `server.js` loads configuration, connects, creates indexes, and listens. Tests and scripts live separately. Express 5 async failures flow to centralized error middleware; the [Express documentation](https://expressjs.com/en/5x/guide/error-handling/) and [Mongoose 8 transaction guide](https://mongoosejs.com/docs/8.x/docs/transactions.html) were checked during implementation.

The React/Vite UI is implemented and tested as described below. Verified real media/provenance, real voter authentication, exhaustive assistive-technology testing, and production deployment remain pending. No production or hosted demo URL is claimed.

## Frontend setup and usage

Keep the configured backend running in one terminal. In a second terminal, from Lab05:

```powershell
cd homework01/client
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

Open `http://127.0.0.1:5173`. With the example's empty VITE_API_BASE_URL, Vite proxies `/api` to `http://127.0.0.1:3001`. This keeps the browser's cookie same-origin. The proxy preserves the browser Origin header, so the backend CLIENT_ORIGIN must match `http://127.0.0.1:5173`. Avoid mixing localhost and 127.0.0.1.

For a direct API connection, set the public VITE_API_BASE_URL to the API origin and configure server CORS/CLIENT_ORIGIN to the exact client origin. SameSite=Strict demo cookies require the client and API to remain same-site; cross-site production hosting needs real authentication and a reviewed cookie policy. For deployed static builds, an empty base URL requires the host to reverse-proxy `/api`; Vite's development proxy is not included in the build.

```powershell
npm.cmd run build
npm.cmd run preview
```

Build output is in ignored `client/dist/`. Preview defaults to port 4173; configure a direct API URL and matching server CLIENT_ORIGIN for that port, or provide a same-origin API proxy. Preview is a static build inspection tool, not production hosting.

The Evidence view shows six records per page. Player/stage changes reset page intent, and displayed page bounds are derived. Refresh retrieves the backend pages using one abort signal; UI filtering/pagination are computed during render with no synchronization effects. Both views use stable database _id keys.

The state provider exposes separate state and dispatch contexts. RefreshButton consumes dispatch only and is memoized against parent re-renders. Tests verify a dispatch-only consumer's render count with React Profiler instrumentation. Theme DOM synchronization and network/media lifecycles are effects; the reducer contains no fetch, storage, DOM writes, or other side effects. Theme is intentionally reset on reload rather than persisted.

Endorse sends PATCH and uses the returned counter without optimistic increments. Sending disables the button. Success, duplicate 409, and server errors have polite status feedback; a rejected/duplicate request never increments local counters. An aborted write can still have reached the server: refresh reconciles the counter, and retry remains protected by the database unique index.

Vertical reels use 100dvh, native scroll-snap, object-fit cover, and an IntersectionObserver threshold of 0.75. Both isIntersecting and intersectionRatio >= 0.75 are required for autoplay. Offscreen/hidden media pauses; teardown disconnects the observer and pauses the video. Browser autoplay rejection exposes a manual play control. Reduced motion disables automatic playback and the CSS marquee while preserving manual controls.

HUD status is a pure FPS calculation: NOMINAL >= 59.4, MARGINAL >= 55 and < 59.4, DESYNC < 55; missing/invalid metrics show UNKNOWN. These labels do not establish real desynchronization or cheating. Default simulated seed records have no video/source URLs; the UI shows Footage not supplied rather than inventing footage.

## Frontend verification

From `homework01/client`:

```powershell
npm.cmd test
npm.cmd run test:e2e
```

Install server dependencies first (`npm.cmd ci` in `server/`). The browser suite uses installed Chrome by default; set PLAYWRIGHT_CHANNEL=msedge for installed Edge, or configure an installed Playwright Chromium. It starts Vite on 5174 and a test-only Express API on 3101, backed by an isolated real MongoDB replica set. The test harness does not use server/.env, production credentials, or the user's database. It inserts eight explicitly simulated test records and records a silent synthetic canvas WebM solely to verify playback. Neither this clip nor the fixtures are esports evidence.

Chrome is launched with `--autoplay-policy=no-user-gesture-required` to isolate the viewport logic. Actual default-browser autoplay can be denied; rejection/fallback and late play promises are tested separately. Tests verify below-threshold pause, manual controls, unmount cleanup, theme/filter/page behavior, signed-cookie success/409, injected 503/read failure, and reduced motion. Automated axe scans found zero violations for the selected WCAG rules in mobile dark/light dashboard and reels. This is not a claim of exhaustive WCAG conformance or a Lighthouse score.

Test output, traces and screenshots are ignored under `client/.cache/`. [TEST_RESULTS.md](client/TEST_RESULTS.md) records observed commands, scope, failures corrected, and limitations.

## Report screenshot guide

Use screenshots of the running app, keeping simulated labels and the limitations notice visible. Caption the data source, browser, viewport, theme, and API/test environment. Do not present browser test fixtures as verified player evidence. The default three-record seed does not exercise page two; the eight-record isolated browser harness does.

Run `npm.cmd run test:e2e` to regenerate these captures under `client/.cache/screenshots/`:

| Capture | Exact screen and report purpose |
| --- | --- |
| dashboard-dark.png | Desktop 1280x900, dark Evidence view, all filters, six cards and Page 1 of 2. Show header/navigation, telemetry, counters and simulated notices. Full-page capture. |
| dashboard-light-filtered.png | Same viewport, light theme, player Himass and simulated-stage-b, two matching records and Page 1 of 1. Demonstrates combined filters and theme. |
| endorsement-success.png | First desktop card immediately after a real successful PATCH. Include Endorsement recorded and the returned count. |
| endorsement-conflict.png | Same cookie and card after a repeated PATCH. Include already recorded feedback and the unchanged counter; use Network response 409 as separate evidence if needed. |
| vertical-reels.png | Desktop feed scrolled to a visible video record. Include SYNTHETIC TEST VIDEO / Not player footage, simulated badge, HUD, Pause and Muted controls. |
| mobile-dashboard.png | Mobile 390x844, dark dashboard, stacked cards, visible labels and usable filter/navigation controls; full-page capture demonstrates no horizontal overflow. |
| mobile-reels.png | Same mobile viewport in the reels view, showing the missing-footage state, telemetry and disabled playback controls for a record with no source. |

Additional manual report captures: take Page 2 of 2 (two cards) in the eight-record harness; the same reel paused after scrolling below 75% visibility; the Network PATCH 200/409 pair; a keyboard focus ring/Skip to content state; and a reduced-motion capture with a static marquee. A screenshot alone cannot prove a reducer is pure or observers disconnect: reference the source/tests and their recorded results for those claims. For React DevTools, record RefreshButton while changing theme/filters/pages; it should have no additional render. Manual DevTools extension profiling is BLOCKED in the automated browser environment; the render-counter/Profiler test passed instead.

## Outstanding verification

Follow-up review on 2026-12-11: build, 14 React tests, 6 browser tests and 22 backend tests passed after correcting stage-filter refresh, tab-return playback and synthetic recorder frame delivery. See the dated follow-up sections in both test-result files. The backend dependency audit additionally lists an [OIDC advisory](https://github.com/advisories/GHSA-c5cf-gf4q-92vj); this app does not configure the affected OIDC callback flow. The audit remains non-clean, and the existing SRV restriction is retained.

- BLOCKED: real authorized player footage, measured telemetry and official provenance were not supplied. There is no verified 60fps source/playback benchmark.
- BLOCKED: persistent production credentials/hosting and real voter authentication are not configured. Local signed-cookie demo and temporary test database are verified.
- BLOCKED: manual React DevTools extension capture and screen-reader/full cross-browser audit are not available in this automated session. Programmatic render isolation, keyboard skip navigation, target sizes, screenshots, reduced motion and selected axe rules were checked.
