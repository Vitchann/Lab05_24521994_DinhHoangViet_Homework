# Homework 01 Task Decomposition

Build a vertical handcam evidence reel archive with telemetry overlays, player/stage filtering, derived pagination, and an idempotent endorsement counter.

Source: PDF pages 19 and 29 (printed slide 30); supporting pages 7–11 and 22–24.

## Progress policy

P01 implements the backend only. Completed backend tasks below have actual automated verification in [TEST_RESULTS.md](server/TEST_RESULTS.md). Combined frontend/backend tasks remain open until their full acceptance criteria pass. Dependencies refer to task IDs in this file; no sibling homework is a dependency. Record real verification evidence before changing `[ ]` to `[x]`.

| Progress / ID | Task | Dependencies | Acceptance criteria |
| --- | --- | --- | --- |
| [ ] HW01-01 | Scaffold standalone client and API | None | React 19/Vite client and Express 5/Mongoose 8 API install from this folder only; real scripts, lockfiles, example environments, and successful build/start evidence exist. |
| [ ] HW01-02 | Implement pure state and split contexts | HW01-01 | Reducer tests prove immutable deterministic transitions; dispatch-only consumers are isolated from context-value updates and profiler evidence records relevant renders. |
| [x] HW01-03 | Define evidence schema and provenance | HW01-B01 | Validated numeric telemetry/counters, timestamps, player/stage metadata, source URL/verification status, and indexes are stored; invalid input is rejected; fixtures are explicitly synthetic. |
| [ ] HW01-04 | Implement reel retrieval and derived browsing | HW01-02, HW01-03 | Player/stage filters and pagination handle empty results and page bounds without derived-state effects; superseded fetches abort and rows use _id keys. |
| [ ] HW01-05 | Implement vertical media lifecycle | HW01-04 | 100dvh scroll-snap and object-fit cover work; threshold 0.75 playback catches rejection, offscreen media pauses, and observers disconnect on unmount. |
| [ ] HW01-06 | Implement telemetry HUD and marquee | HW01-05 | HUD displays the three metrics and units with explicit unknown states; badge boundaries are checked; reduced-motion stops the CSS marquee. |
| [x] HW01-07 | Implement server-managed demo voter identity and signatures | HW01-03 | Server derives identity from a signed cookie, the compound unique index exists, forged body identity is rejected, and cookie tampering fails; demo limitations are documented and production demo mode is refused. |
| [x] HW01-08 | Implement transactional endorsement API | HW01-07 | PATCH endpoint atomically commits signature plus $inc; valid requests succeed, duplicates return 409, missing reels 404, invalid IDs 400, and partial failures roll back. |
| [x] HW01-09 | Verify concurrency and retry invariants | HW01-08 | Record baseline counts; N distinct accepted voters add exactly N, concurrent same-voter requests add one, duplicate retries add zero, and injected failures leave no partial writes. |
| [ ] HW01-10 | Complete accessibility and performance review | HW01-06, HW01-09 | Keyboard and playback controls work, targets/contrast and reduced-motion pass inspection; record measured performance conditions without claiming guaranteed 60fps. |
| [ ] HW01-11 | Prepare reproducible demo and handover | HW01-10 | README has tested setup commands, authorized/synthetic media provenance, demo steps, real test evidence, API contract, and known limitations; prompt and AI audit entries are current. |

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
- HW01-01 remains open because React/Vite is unimplemented. HW01-04 remains open because browser derived-state/fetch behavior is unimplemented. No UI, accessibility score, real esports provenance, production authentication, or deployment result is claimed.
