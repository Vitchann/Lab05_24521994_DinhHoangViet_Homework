# Homework 02 Task Decomposition

Build an evidence dashboard and a browser-agent interface with three typed tools, explicit approval for draft writes, and published agent policies.

Source: Lab 05 PDF pages 20 and 30 (printed slide 31); supporting pages 15–16, 26, and 28.

## Progress policy

Checkboxes represent implementation and checks actually observed. `BLOCKED` means an external capability/configuration is unavailable; it is not a completed acceptance criterion.

| Status / ID | Task | Dependencies | Acceptance criteria |
| --- | --- | --- | --- |
| [x] HW02-01 | Create independent frontend and backend | None | Separate installable React 19/Vite and Express 5/Mongoose 8 projects start, build, use separate environment templates, and import no sibling homework code. |
| [x] HW02-02 | Implement reducer and split contexts | HW02-01 | Pure reducer; state and dispatch contexts are separate; selectors derive filters/pagination; dispatch-only render behavior has a regression test. |
| [x] HW02-03 | Model evidence, timeline and appeal drafts | HW02-01 | Validated schemas include provenance and verification status; unknown sources remain unknown; seed fixtures are labeled simulated and do not overwrite user edits. |
| [x] HW02-04 | Implement read APIs and limits | HW02-03 | Paginated/filterable reads, validation and errors work; exact 100/minute read limit is tested; reads do not mutate data. |
| [x] HW02-05 | Build human evidence and draft flow | HW02-02, HW02-04 | Dashboard has filter, timeline, loading/error/empty states and accessible draft-review controls; axe scan has no WCAG 2.1 A/AA violations in tested dashboard state. |
| [x] HW02-06 | Verify the WebMCP contract | HW02-01 | Official current API and lifecycle are documented; installed browsers are probed; unsupported-browser fallback is covered. Native discovery is explicitly reported as blocked where unavailable. |
| [x] HW02-07 | Register typed read-only tools | HW02-04, HW02-06 | Telemetry and timeline tools validate strict schemas, return provenance/caveats, and do not persist changes. |
| [x] HW02-08 | Gate appeal draft persistence | HW02-03, HW02-05, HW02-06 | Draft tool validates input, presents exact content for explicit approval, and persists only after approval; cancel/abort/error paths do not write. Demo identity limits are clear. |
| [x] HW02-09 | Verify lifecycle and fallback | HW02-07, HW02-08 | StrictMode lifecycle tests cover registration and cleanup; canceled async operations do not stage writes; normal UI remains available without native WebMCP. |
| [x] HW02-10 | Verify trust and authorization boundaries | HW02-08, HW02-09 | Strict tool schemas reject extra fields; demo writes require signed session, same origin and approval; user/source content is rendered as text; production disables demo writes. |
| [x] HW02-11 | Publish agent directory and contract | HW02-07, HW02-08 | `/llms.txt`, `/robots.txt`, README and tool schemas describe actual routes, schemas, limits, caveats and human approval. |
| [ ] BLOCKED HW02-12 | Complete native agent demonstration and handover | HW02-10, HW02-11 | Native browser agent discovers and invokes the tools, with approved and canceled draft demonstrations, and the handover records real browser evidence. Current installed browser builds do not expose `document.modelContext`; this external acceptance cannot be completed here. |

## Verification evidence

### Foundation and backend

- Date: 2026-12-11. `npm.cmd run check` and `npm.cmd test` from `homework02/server/` passed. The test suite uses `mongodb-memory-server`, an actual temporary MongoDB process, and covers models, API routes, invalid/missing records, filtering, owner-scoped drafts, consent/origin requirements, seed repeatability, rate limit and server startup. It does not verify a persistent user-configured MongoDB instance.
- Server manifests and lockfiles are separate from the client. `.env.example` files use placeholders; the secret is read server-side only. The demo cookie is not user authentication and writes are refused in production.
- The seeded Himass and TanVuu fixtures are explicitly simulated; no real event, telemetry or ban record is asserted.

### Frontend and WebMCP

- Date: 2026-12-11. `npm.cmd test -- --reporter=dot` from `homework02/client/`: 25 tests passed across 7 files, including pure reducer/split-context render behavior, filters, pagination, API cancellation, WebMCP schemas/lifecycle, approval/cancel paths and an axe WCAG 2.1 A/AA scan of the dashboard fallback state. JSDOM emits a non-failing `HTMLCanvasElement.getContext()` not-implemented diagnostic from axe; all tests pass.
- `npm.cmd run build` and `npm.cmd run check:dev-server` passed earlier in this implementation. The latest dependency and accessibility changes require the final build rerun before delivery.
- Browser feature probe on secure localhost: Microsoft Edge 158.0.4370.61 and Google Chrome 159.0.8154.59 both lacked `document.modelContext` and `navigator.modelContext`. Native discovery/execution therefore remains BLOCKED; controlled lifecycle tests and the manual panel are not claimed as a native agent demonstration.
- The dashboard uses semantic regions, skip navigation, labeled controls, visible keyboard focus, 44px interactive controls, reduced-motion CSS and a narrow-screen layout. The automated axe result applies to the tested fallback state only; it is not a full manual WCAG audit.

### Agent directory and security contract

- Date: 2026-12-11. Added static `/llms.txt` and `/robots.txt`; documented the HTTP and tool contract in both `/llms.txt` and `README.md`. Build output must include both files.
- Draft persistence is a private local demo only. The signed demo session is not real authentication; the human approval header is not a substitute for authorization. Never expose this write flow publicly without real authentication, authorization and production session controls.

## Remaining limitations

- Native WebMCP cannot be demonstrated on the installed browser builds.
- A persistent local MongoDB URI and credentials have not been configured or verified.
- Full hands-on keyboard/screen-reader and mobile-device review remains outside the automated checks. Do not describe the axe test as a complete accessibility certification.
