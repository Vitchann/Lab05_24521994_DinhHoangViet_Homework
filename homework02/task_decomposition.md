# Homework 02 Task Decomposition

Build a human-facing evidence interface and a browser agent interface with three typed tools, explicit consent for staged appeals, and published agent policies.

Source: PDF pages 20 and 30 (printed slide 31); supporting pages 15–16, 26, and 28.

## Progress policy

Task checkboxes reflect the currently verified implementation below. Documentation scaffolding alone does not complete an application task. Dependencies refer to task IDs in this file; no sibling homework is a dependency. Record real verification evidence before changing `[ ]` to `[x]`.

| Progress / ID | Task | Dependencies | Acceptance criteria |
| --- | --- | --- | --- |
| [x] HW02-01 | Scaffold independent evidence application | None | Standalone React 19/Vite and Express 5/Mongoose 8 install/build/start with separate local configuration and no sibling imports. |
| [x] HW02-02 | Implement pure reducer and split contexts | HW02-01 | Deterministic immutable reducer and separate state/dispatch providers are verified; evidence filters/pagination are derived during render. |
| [x] HW02-03 | Model evidence, timeline provenance, and drafts | HW02-01 | Schemas validate fields, units, timestamps, provenance, and verification states; missing sources produce unknown results and fixtures are labeled. |
| [x] HW02-04 | Implement validated read APIs and rate limits | HW02-03 | Telemetry/timeline reads return documented structures; malformed input is rejected, no reads write data, and rate-limit checks prove 429 above 100 reads/minute per documented scope. |
| [ ] HW02-05 | Build accessible human evidence and draft flow | HW02-02, HW02-04 | Users can inspect evidence, compare sourced timestamps, and review proposed draft content with keyboard access and loading/empty/error states. |
| [x] HW02-06 | Verify WebMCP compatibility contract | HW02-01 | Record actual browser/build and official API references; use document.modelContext and a React lifecycle hook; demonstrate native supported/unsupported behavior and the human fallback. |
| [x] HW02-07 | Register typed read-only tools | HW02-04, HW02-06 | Both required read tools validate schemas, expose read-only metadata, return sourced output, and make no persistent changes. |
| [ ] HW02-08 | Implement draft consent gate and persistence | HW02-03, HW02-05, HW02-06 | draftCommunityAppeal validates input and stages only after explicit application-dialog approval; cancel, denial, missing dialog, and errors produce no mutation. |
| [ ] HW02-09 | Verify tool lifecycle and fallback | HW02-07, HW02-08 | StrictMode mount/unmount/remount leaves no duplicates or ghost tools; unsupported browsers retain the human interface; async teardown does not dispatch stale results. |
| [ ] HW02-10 | Verify injection and authorization boundaries | HW02-08, HW02-09 | Adversarial chat/source text cannot trigger tools or bypass approval; invalid and unauthorized API writes fail; safe rendering and canceled actions are demonstrated. |
| [ ] HW02-11 | Publish agent directory and contract | HW02-07, HW02-08 | /llms.txt and /robots.txt are reachable and match implemented endpoints and policy; a two-column human/agent contract documents schemas, limits, and consent. |
| [ ] HW02-12 | Prepare dual-interface demo and handover | HW02-10, HW02-11 | Demo shows human and agent reads, approved draft, canceled draft, and unsupported-browser fallback; README records tested setup, real evidence, limitations, and current AI logs. |

## Verification evidence

No implementation checks have run. For each completed task, append its ID, date, changed files/commit if available, exact command or manual procedure, observed result, and evidence location. Record failures as failures; do not substitute planned checks for observed results.

### Foundation progress evidence (HW02-01 remains in progress)

- Date: 2026-12-11.
- Created independent `client/` and `server/` package manifests and lockfiles, a minimal Vite/React entrypoint, an Express app with health route and centralized errors, MongoDB environment-based connection setup, and client/server `.env.example` files.
- `server/`: `npm.cmd run check` passed; `npm.cmd ls --depth=0` reported Express 5.3.0 and Mongoose 8.24.13.
- `client/`: `npm.cmd run build` passed with Vite 7.3.8 and React 19.3.1; `npm.cmd ls --depth=0` reported no invalid/missing top-level dependencies.
- Backend process startup was verified against a temporary MongoDB instance by `test/startup.test.js`; the client dev server was started by `npm.cmd run check:dev-server` and served its React entrypoint. A persistent local MongoDB configuration is still not available, but the independent project scaffold acceptance passed.

### Data model progress evidence (HW02-03 implementation complete; API acceptance pending)

- Date: 2026-12-11.
- Added validated EvidenceReel/telemetry, BanTimelineRecord and CommunityAppealDraft schemas with timestamps, provenance/units, verification labels and query indexes. Added an insert-only seed for two clearly SIMULATED fixtures and no invented ban records.
- `npm.cmd test` from `homework02/server/`: 4 model validation/index tests passed. `npm.cmd run check` passed.
- Model/API persistence and repeat-seed behavior passed against temporary MongoDB. A persistent user-configured local database remains unverified.
- During test development, two incorrect test assumptions were corrected and verified; see AUD-010 in the root AI failure audit.

### Data API verification evidence (HW02-03 and HW02-04)

- Date: 2026-12-11.
- `npm.cmd test` from `homework02/server/`: 11 tests passed against a temporary MongoDB server, including filtered/paginated reel reads, telemetry, unknown IDs, missing data, strict query validation, empty ban timeline, and 101 reads from one client resulting in HTTP 429.
- `npm.cmd run check` passed. No read endpoint writes or fabricates ban records; missing telemetry/source remains null and unverified.
- The in-memory MongoDB integration environment verifies API/database behavior but does not replace validation against a user-configured persistent database. Seed repeatability against persistent local MongoDB remains pending.
- After the consent phase, the current backend suite also verifies server-issued session cookie attributes, same-origin restriction, consent required before persistence, per-session draft isolation, and safe rejection of unknown evidence IDs.
- The seed function was run twice against temporary MongoDB: it created exactly two simulated fixtures and did not overwrite an edited record.

### Frontend state architecture evidence (HW02-02)

- Date: 2026-12-11.
- Added pure `appReducer`, independent state/dispatch contexts and hooks, plus render-derived evidence filters and pagination in `selectEvidence`.
- `npm.cmd test` from `homework02/client/`: 5 reducer/context tests passed, including a render-count check proving dispatch-only consumers do not re-render after state updates.
- `npm.cmd run build` passed with Vite 7.3.8. React DevTools profiler capture was not available; the focused render-count regression is the observed evidence.

### WebMCP read-tool progress evidence (HW02-06/07/09 in progress)

- Date: 2026-12-11.
- Reviewed the [current Chrome WebMCP API guide](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-javascript-tools) and [Chrome API updates](https://developer.chrome.com/docs/ai/webmcp/updates). The current surface is `document.modelContext`; registration is asynchronous and owned with an AbortSignal. `client.requestUserInteraction()` and `unregisterTool()` are not part of the current contract.
- Added `use-webmcp-tool` (the React integration listed by the Chrome guide), two strict read-only tools, structured error/provenance output and a manual testing panel that clearly identifies itself as a non-native test harness.
- Controlled mocked-capability test passed registration/cleanup under React StrictMode; manual panel fallback and strict schema/cancellation tests pass. `npm.cmd test`: 16 tests passed; `npm.cmd run build` passed.
- Native tool discovery/execution is unavailable in the installed browser; mocked lifecycle evidence does not count as native support.
- Browser feature probe: Microsoft Edge 158.0.4370.61 and Google Chrome 159.0.8154.59 on a secure localhost origin both reported `document.modelContext` and `navigator.modelContext` as unavailable. No experimental flags were enabled. The real native-agent demonstration is BLOCKED in these installed builds; the ordinary dashboard and manual test harness remain usable.
- The checked compatibility/read-tool tasks rely on official contract review, lifecycle tests with a controlled supported API, and real-browser unsupported fallback verification. They do not mean native WebMCP is available or verified in this environment.

### Evidence dashboard progress evidence (HW02-05 in progress)

- Date: 2026-12-11.
- Added the dashboard, provenance-aware evidence cards, player/stage/verification filters, render-derived pagination, selected-evidence timeline comparison, loading/empty/error states and AbortController cleanup.
- `npm.cmd test` from `homework02/client/`: all 10 tests at that phase passed, including filter, page reset, error and abort behavior. `npm.cmd run build` passed.
- Proposed appeal review/consent, keyboard audit, contrast measurements and browser-level usability evidence remain for later phases; HW02-05 is not marked complete.

### Draft consent and persistence evidence (HW02-08 in progress)

- Date: 2026-12-11.
- Added `draftCommunityAppeal` with strict input validation, linked evidence review, an accessible explicit approval dialog, cancel-without-write behavior, server-issued demo identity and owner-scoped draft persistence. Demo writes are disabled in production and are not real authentication.
- `npm.cmd test` from `homework02/server/`: 14 tests passed against temporary MongoDB, including approval requirements, origin checks, per-session isolation, seed repeatability and input rejection. `npm.cmd run check` passed.
- `npm.cmd test` from `homework02/client/`: 24 tests passed at this checkpoint, covering modal approval/cancel, cancellation signal, no write when consent UI/session fails, API write only after approval, strict schemas, feature fallback and registration lifecycle.
- The full browser workflow and accessibility audit remain pending; HW02-08 is not checked until the integrated acceptance flow is verified.
