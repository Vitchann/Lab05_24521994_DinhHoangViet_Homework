# Homework 01 Task Decomposition

Build a vertical handcam evidence reel archive with telemetry overlays, player/stage filtering, derived pagination, and an idempotent endorsement counter.

Source: PDF pages 19 and 29 (printed slide 30); supporting pages 7–11 and 22–24.

## Progress policy

P01 implemented the backend; P02 implements and verifies the frontend against it. Evidence is recorded in [backend results](server/TEST_RESULTS.md) and [frontend results](client/TEST_RESULTS.md). A completed local/simulated-data task does not imply production authentication, real footage, or all manual audits are verified; those BLOCKED items are listed explicitly below. Dependencies refer to task IDs in this file; no sibling homework is a dependency.

| Progress / ID | Task | Dependencies | Acceptance criteria |
| --- | --- | --- | --- |
| [x] HW01-01 | Scaffold standalone client and API | None | React 19/Vite client and Express 5/Mongoose 8 API install from this folder only; real scripts, lockfiles, example environments, and successful build/start evidence exist. |
| [x] HW01-02 | Implement pure state and split contexts | HW01-01 | Reducer tests prove immutable deterministic transitions; dispatch-only consumers are isolated from context-value updates and programmatic React Profiler/render-counter evidence records relevant renders. |
| [x] HW01-03 | Define evidence schema and provenance | HW01-B01 | Validated numeric telemetry/counters, timestamps, player/stage metadata, source URL/verification status, and indexes are stored; invalid input is rejected; fixtures are explicitly synthetic. |
| [x] HW01-04 | Implement reel retrieval and derived browsing | HW01-02, HW01-03 | Player/stage filters and pagination handle empty results and page bounds without derived-state effects; superseded fetches abort and rows use _id keys. |
| [x] HW01-05 | Implement vertical media lifecycle | HW01-04 | 100dvh scroll-snap and object-fit cover work; threshold 0.75 playback catches rejection, offscreen media pauses, and observers disconnect on unmount; actual playback is checked with explicitly synthetic silent video in an autoplay-permitted Chrome. |
| [x] HW01-06 | Implement telemetry HUD and marquee | HW01-05 | HUD displays the three metrics and units with explicit unknown states; badge boundaries are checked; reduced-motion stops the CSS marquee. |
| [x] HW01-07 | Implement server-managed demo voter identity and signatures | HW01-03 | Server derives identity from a signed cookie, the compound unique index exists, forged body identity is rejected, and cookie tampering fails; demo limitations are documented and production demo mode is refused. |
| [x] HW01-08 | Implement transactional endorsement API | HW01-07 | PATCH endpoint atomically commits signature plus $inc; valid requests succeed, duplicates return 409, missing reels 404, invalid IDs 400, and partial failures roll back. |
| [x] HW01-09 | Verify concurrency and retry invariants | HW01-08 | Record baseline counts; N distinct accepted voters add exactly N, concurrent same-voter requests add one, duplicate retries add zero, and injected failures leave no partial writes. |
| [x] HW01-10 | Complete scoped accessibility and performance review | HW01-06, HW01-09 | Keyboard skip/playback controls work; automated target/contrast and reduced-motion checks pass; desktop/mobile captures are inspected; development navigation timing is recorded without claiming guaranteed 60fps or exhaustive WCAG compliance. |
| [x] HW01-11 | Prepare reproducible local demo and handover | HW01-10 | README has setup commands, synthetic media provenance, reproducible isolated-demo tests, screenshot instructions, real test evidence, API contract, and known limitations; prompt and AI audit entries are current. |

## Verification evidence

### P01 backend tasks

| Progress / ID | Task | Dependencies | Acceptance criteria |
| --- | --- | --- | --- |
| [x] HW01-B01 | Scaffold standalone backend | None | Express 5/Mongoose 8 manifests and lockfile, environment configuration, required source folders, syntax check, and real server startup/HTTP smoke test pass. |
| [x] HW01-B02 | Implement validated retrieval APIs | HW01-03 | List/detail/telemetry endpoints, combined player/stage filtering, pagination, invalid ObjectIds, missing documents, and safe errors pass automated checks. |
| [x] HW01-B03 | Add non-destructive simulated seed CLI | HW01-03 | Seed labels all fixtures simulated, uses null source/video URLs, repeats without duplicating fixtures, and preserves existing endorsements in real MongoDB tests. |
| [x] HW01-B04 | Verify backend and dependency policy | HW01-09, HW01-B02, HW01-B03 | Syntax, 9 unit tests, and 13 real MongoDB integration tests pass; installed driver override is verified; remaining npm audit advisory and enforced URI mitigation are documented. |

- Date: 2026-12-09 (Asia/Saigon); prompt: P01.
- Evidence: [server/TEST_RESULTS.md](server/TEST_RESULTS.md), [unit tests](server/test/unit.test.js), and [integration tests](server/test/integration.test.js).
- Commands: `npm.cmd run test:all`, `npm.cmd ls mongodb`, and `npm.cmd audit --omit=dev --json` from `homework01/server`.
- Observed: all 22 tests passed with MongoDB 7.0.24; 12 distinct voters produced 12 increments, and 12 same-voter requests produced one increment and 11 conflicts. Forced counter failure left zero signatures/increments. Standalone MongoDB returned 503 without partial writes. The seed CLI and actual server entrypoint passed.
- Audit caveat: dependency audit exits 1 with two affected critical entries for one SRV advisory; this is not reported as an audit pass. Standard URI enforcement implements the advisory's documented workaround.
- At the end of P01, UI-dependent tasks remained open. Their P02 verification is recorded below; no real esports provenance, production authentication, deployment, or Lighthouse score is claimed.

### P02 frontend verification

- Date: 2026-12-09 (Asia/Saigon); prompt: P02.
- Commands from client/: `npm.cmd run build`, `npm.cmd test`, `npm.cmd run test:e2e`. Backend regression command from server/: `npm.cmd run test:all`.
- Observed final results: production build passed; 12 React tests passed; 6 Chrome end-to-end tests passed; backend 9 unit and 13 integration tests passed again. No skipped tests in these successful runs.
- State evidence: frozen-state reducer checks, derived selectors/FPS boundary checks, a dispatch-only consumer render count remaining unchanged after state updates, and React Profiler callbacks. Manual extension capture is separately BLOCKED below.
- Browser evidence: real signed-cookie PATCH 200/409 with unchanged duplicate counter; injected 503/read error handling; filters/page reset/theme/skip navigation; real synthetic WebM autoplay/pause/mute and observer teardown; reduced motion; 390x844 target/overflow checks; zero selected axe violations in dark/light/mobile/reels scans. Native autoplay is tested with an explicit browser policy flag, not assumed universal.
- Performance observation: development DOMContentLoaded 383.5 ms at 1280x900 in HeadlessChrome 158, local Vite/Express/MongoDB harness. This single observation is not a production benchmark or a 60fps measurement.
- Evidence: [client/TEST_RESULTS.md](client/TEST_RESULTS.md), [React tests](client/test/app.test.jsx), [browser tests](client/e2e/frontend.spec.js), and generated ignored captures in client/.cache/screenshots/.

### Remaining external verification (not completed)

| Status | Item | Missing requirement |
| --- | --- | --- |
| BLOCKED | Verified real footage, telemetry and 60fps source/playback verification | Authorized source media and measured provenance have not been supplied; the available video is synthetic test material. |
| BLOCKED | React DevTools extension screenshot | The automated Chrome session has no React DevTools extension; programmatic Profiler/render-counter isolation is verified instead. |
| BLOCKED | Exhaustive screen-reader/cross-browser assessment | Real assistive-technology/manual sessions and additional browsers are outside the available run; selected automated WCAG checks and keyboard behavior passed. |
| BLOCKED | Production authentication/hosting configuration | Real auth, production credentials and hosting are not configured. The local demo and isolated replica-set tests require no production credentials and passed. |
