# Homework 03 Task Decomposition

Build two isolated real-time chat rooms with Firebase Google sign-in, token-verified API access, MongoDB Change Streams, Pusher, accessible responsive layout, and production deployment.

Source: PDF pages 21 and 31 (printed slide 32); supporting pages 13–14, 25–27, and 32.

## Progress policy

Documentation scaffolding does not complete an application task. Statuses below reflect only observed implementation checks; a dependency refers to task IDs in this file and no sibling homework is a dependency.

| Progress / ID | Task | Dependencies | Acceptance criteria |
| --- | --- | --- | --- |
| [x] HW03-01 | Scaffold independent chat client and server | None | Client/server packages install independently; client build and backend entrypoint smoke test pass against a temporary replica set; environment templates and dependency lockfiles exist. |
| [x] HW03-02 | Implement room state and split contexts | HW03-01 | Pure reducer handles room selection/history/message deduplication without side effects; state and dispatch contexts are split and covered by focused tests. |
| [ ] BLOCKED HW03-03 | Configure modular Google authentication | HW03-01 | Modular popup sign-in and logout are implemented, but token acquisition against the user's Firebase project cannot be verified until public Firebase app configuration is supplied. No service-account secret enters the client build. |
| [x] HW03-04 | Implement token guard and room authorization | HW03-03 | Missing/invalid tokens receive 401 before writes/channel signing; allowed-room checks reject unknown rooms and sender identity/role come from verified claims. Tested with an injected verifier. |
| [x] HW03-05 | Implement message schema and scoped REST API | HW03-04 | Both rooms have validated paginated history and writes; IDs/timestamps are stable, invalid input and request-provided identity/role are rejected. |
| [x] HW03-06 | Implement resilient Change Stream fanout | HW03-05 | Replica-set insert events publish only to matching private room channels; 50 events, duplicate start, forced stream error recovery, shutdown close, and bounded Pusher delivery retry are tested. |
| [ ] BLOCKED HW03-07 | Implement room subscription lifecycle | HW03-02, HW03-04, HW03-06 | Hook unit tests verify one live client across room changes and StrictMode cleanup. Actual Pusher network subscription cannot be verified without an app key/secret/cluster. |
| [x] HW03-08 | Integrate history and live messages | HW03-05, HW03-07 | Paginated history is abortable on room change; reducer deduplicates API/live arrivals by `_id`, scopes messages by room and clears private history on sign-out. |
| [ ] BLOCKED HW03-09 | Verify concurrency and socket hygiene | HW03-08 | Unit tests cover lifecycle and server tests cover 50 replica-set inserts. The required actual-network evidence for 20 messages, burst delivery, room changes/remount/logout is unavailable without Pusher credentials and browser sessions. |
| [x] HW03-10 | Implement and test responsive accessible drawer | HW03-08 | 600px container-query drawer, focus/escape handling, `aria-expanded`/`aria-controls`, reduced motion, polite single-message announcements and minimum control targets are implemented; axe state scan and main text contrast pairs pass. Hands-on device/screen-reader review remains separate. |
| [ ] BLOCKED HW03-11 | Measure accessibility and complete error review | HW03-09, HW03-10 | axe login-state scan passes. Lighthouse 95+ and full hands-on keyboard/screen-reader review have not been measured. |
| [ ] BLOCKED HW03-12 | Prepare production service configuration | HW03-11 | Added a Render Blueprint for the HW03 static client and API with secret prompts and cross-service URL wiring. Still requires a Render Blueprint sync, Atlas replica-set URI/network access, a rotated Firebase service-account key, Firebase authorized domain, and production Pusher settings. |
| [ ] BLOCKED HW03-13 | Deploy and smoke-test production | HW03-12 | Requires user-owned Firebase/Pusher/database/hosting configuration, which is not present. No deployment is claimed. |
| [x] HW03-14 | Complete local handover and AI audit | HW03-01 | README records repository, reproducible setup, measured test/build evidence, actual AI corrections and unconfigured production integrations as BLOCKED; no deployment is fabricated. |

## Verification evidence

- Date: 2026-12-11. Client and server are independent projects under this homework. `npm.cmd install --no-audit --no-fund` completed in each project and generated lockfiles. Root and per-project environment templates contain placeholders only; `.env` is ignored.
- Backend: `npm.cmd test` from `server/` passed 10 tests. `chat.test.js` exercises bearer rejection, injected token verification, sender identity/role derivation, strict body/room/query checks, room-scoped pagination, form-encoded Pusher auth, 50 inserts and delivery retry through a temporary one-node MongoDB replica set. `change-stream.test.js` verifies reconnection after stream error and shutdown close. `startup.test.js` starts the actual server entrypoint against a separate temporary replica set and gets HTTP 200 from health. `npm.cmd run check` passed.
- Frontend: `npm.cmd test` from `client/` passed 10 tests across 5 files, including reducer deduplication/sign-out clearing, bearer headers, mocked Pusher room-change/StrictMode cleanup, drawer focus/Escape behavior, history abort on room switch, axe WCAG 2.1 A/AA scans, and contrast ratios for main text/control pairs. JSDOM emits a non-failing canvas `getContext()` diagnostic from axe. `npm.cmd run build` passed with Vite 7.3.8.
- External checks not implied by these tests: Firebase project sign-in and real ID-token verification, Pusher channel authorization/delivery, actual browser WebSocket count, Lighthouse score, production deploy, and hands-on device/screen-reader review. These require configuration or facilities unavailable in this workspace and remain BLOCKED/unmeasured.
