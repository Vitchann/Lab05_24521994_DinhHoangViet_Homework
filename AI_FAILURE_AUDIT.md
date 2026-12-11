# AI Failure Audit

## Audit policy

Record actual AI-generated failures, their originating prompt, root cause, affected files, corrected diff or exact code contract, and observed verification. Preserve failed checks honestly. A suspected risk from the assignment is not an observed application defect. Do not invent historical failures or mark a manual fix verified before testing it.

The user's additional AI-recording sentence was truncated; the final policy must be updated when that clarification arrives.

## Actual tooling issue

### AUD-001 — Local PDF extraction failed on console encoding

- Date / scope: 2026-12-09, documentation preparation; related prompt P-001.
- Failure: The first Python PDF extraction used the legacy fitz import and the console's cp1252 output encoding. The installed library emitted a deprecation warning, then a UnicodeEncodeError interrupted extraction.
- Root cause: Deprecated import alias and a console encoding unable to encode the PDF's special glyphs.
- Correction: Use `import pymupdf` and `sys.stdout.reconfigure(encoding='utf-8')` before printing extracted text.
- Verification: The corrected extraction completed successfully; physical pages 19–24 were also read in a focused extraction. No application source was affected.
- Status: Resolved for this local documentation workflow.

### AUD-002 — Non-English fragment in the initial prompt log

- Date / scope: 2026-12-09, Prompt_log.md; related prompt P-001.
- Failure: The documentation check found that the draft prompt log quoted the user's truncated Vietnamese phrase, contrary to the English-only technical documentation rule.
- Root cause: Preserving the original fragment instead of recording only its English meaning.
- Correction: Replaced the original-language fragment with an explicitly identified English paraphrase.
- Verification: The follow-up Python documentation check passed for all 15 files, including the English-prose scan, local links, 37 unchecked tasks with ordered dependencies, and 12 Git ignore cases.
- Status: Verified for documentation scope.

## Application failure records

At the initial documentation scaffold no application code existed. P01 subsequently implemented and tested the Homework 01 backend. No API test assertion failed in the completed runs; the actual dependency findings and correction below must not be mistaken for a clean security audit or verified production deployment.

### AUD-003 - Generated dependency selection retained an affected MongoDB driver

- Date / homework / prompt: 2026-12-09, Homework 01, P01.
- Faulty suggestion: The initial Express 5/Mongoose 8 manifest resolved Mongoose 8.24.13 with MongoDB driver 6.20.0 without an explicit transitive-driver security policy.
- Observed failure: `npm.cmd audit --omit=dev --json` reported the MongoDB timeout reply and SRV validation advisories. Functional tests passing did not establish dependency safety.
- Root cause: Selecting the requested Mongoose major does not ensure its transitive driver includes all later patches.
- Corrected contract: `server/package.json` overrides Mongoose's driver to 6.22.0. `src/config/env.js` validates explicit `mongodb://` hosts only and rejects timeoutMS; `config/database.js` also enforces this policy before connection.
- Verification: `npm.cmd ls mongodb` confirms Mongoose uses overridden driver 6.22.0. Nine unit and thirteen integration tests pass after installing that tree, including URI restrictions, transactions, concurrency, rollback, seed CLI, server startup, and standalone rejection.
- Remaining limitation: The SRV advisory's full package fix requires driver 7.8.0, outside this lab's tested Mongoose 8 driver major. The documented explicit-host workaround is enforced. npm audit still exits 1 with two affected dependency entries for the remaining advisory; this is a mitigated configuration, not a clean dependency audit.
- Sources: [timeout reply advisory](https://github.com/advisories/GHSA-77w5-j825-v4qm), [SRV advisory and workaround](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c).
- Status: Timeout driver fix and URI policy verified; residual dependency advisory disclosed.

### AUD-004 - Installing after adding an override did not update the existing dependency tree

- Date / homework / prompt: 2026-12-09, Homework 01, P01.
- Failure: `npm install` and `npm update mongodb` reported up-to-date after the override was added, but `npm ls mongodb` returned ELSPROBLEMS and showed nested driver 6.20.0 invalid against the new 6.22.0 override.
- Root cause: The existing lock/tree retained the earlier nested resolution; relying on the install success message would have falsely reported the patch applied.
- Correction: Preserved the generated dependencies and old lockfile under ignored `server/.cache/`, then performed a fresh install from the updated manifest to generate the committed lockfile. No source or sibling homework file was removed.
- Verification: The fresh `npm ls mongodb` exits successfully with overridden/deduplicated 6.22.0. All 22 backend tests passed against that installation.
- Status: Verified for the local installation and final lockfile.

### AUD-005 - Browser fixture video returned 404 from the generated test server

- Date / homework / prompt: 2026-12-09, Homework 01, P02.
- Faulty generated code: The test-only route called sendFile on the fixed .cache/synthetic.webm path with default options.
- Expected / observed: Browser playback should decode the generated fixture; Express instead returned NotFoundError because its default file policy ignores dot-directory paths. The first browser run passed five tests and failed the real-video check; it was not reported as a complete pass.
- Root cause: The generated harness overlooked Express sendFile dot-path handling.
- Correction: The route now passes `{ dotfiles: 'allow' }` for that one fixed test clip. It does not accept a requested path or expose the cache directory. Production backend source is unchanged.
- Verification: Real Chrome playback of the generated VP8 clip passed in the final six-test suite, including pause, mute, threshold and cleanup checks.
- Evidence: homework01/client/scripts/e2e-api.mjs, e2e/frontend.spec.js, and client/TEST_RESULTS.md.
- Status: Verified for the isolated browser fixture server.

### AUD-006 - Generated media test assumed fixture ordering and browser autoplay policy

- Date / homework / prompt: 2026-12-09, Homework 01, P02.
- Faulty assumption: The browser test expected the first video node to play immediately after opening the feed. The real API sorts newest-first, so the two media records were after six missing-video records. A mandatory snap container also cannot reliably hold a 40% scroll offset for a boundary assertion.
- Correction: Locate the actual card containing the first video, scroll to its computed position, and temporarily disable snapping only during the below-threshold test probe; restore production snapping before completing the test.
- Additional observed limitation: After correcting source serving/order, intermediate full browser runs still intermittently observed paused playback and the app's rejection fallback. The exact browser permission/async cause was not conclusively isolated; a passing single run was not treated as proof of universal autoplay.
- Test contract: Launch the test Chrome with explicit no-user-gesture-required autoplay permission to verify visibility and media lifecycle. Exercise rejected play promises separately in React tests; production still catches rejection and provides manual playback. No unsupported claim about every browser's default autoplay behavior is made.
- Verification: The final build, 12 React tests, and all 6 browser tests passed. Browser assertions verify actual media playback, partial-visibility pause, controls, and observer count reaching zero on unmount. DOM tests verify rejected/late play promises and no play from a queued callback after cleanup.
- Status: Harness assumptions corrected and scoped browser behavior verified; default-browser permission variability remains a documented limitation.

### AUD-007 - A refreshed archive retained a stage absent from its select options

- Date / scope: 2026-12-11, Homework 01 frontend.
- Observed failure: A regression test selected simulated-stage-b, then loaded records containing only simulated-stage-a. The reducer retained the removed stage, leaving an empty result while the controlled select had no matching option.
- Root cause: load/success replaced the records without reconciling the dynamic stage selection.
- Correction: The pure reducer preserves a stage only if the new records contain it; otherwise it resets the selection to all stages. No derived-state synchronization effect was added.
- Verification: The new regression failed before correction and passed afterward; all 14 React tests and 6 browser tests passed.
- Files: homework01/client/src/context/appReducer.js; homework01/client/test/app.test.jsx.
- Status: Verified.

### AUD-008 - Visible reels did not resume after returning to a tab

- Date / scope: 2026-12-11, Homework 01 media lifecycle.
- Observed failure: After visibilitychange paused a playing visible reel, returning to the tab did not call play again because the intersection threshold had not changed. A regression expected two play calls and observed one.
- Root cause: The visibility listener handled the hidden case only.
- Correction: On return, attempt autoplay only for an already-visible card, retaining manual-pause and reduced-motion guards. Recheck document visibility and motion preference when a pending play promise resolves.
- Verification: The regression failed before correction and passed afterward, including the check that manual pause remains respected; all 14 React tests and 6 browser tests passed.
- Files: homework01/client/src/hooks/useReelPlayback.js; homework01/client/test/app.test.jsx.
- Status: Verified.

### AUD-009 - Synthetic recordings could contain a WebM header without frames

- Date / scope: 2026-12-11, Homework 01 browser test fixtures.
- Observed failure: Earlier browser runs produced a 110-byte WebM, returned HTTP 200 but failed playback with NotSupportedError. Source serving and autoplay permission alone did not establish a usable recording.
- Root cause: The detached canvas capture relied on automatic frame delivery. The harness neither explicitly requested frames nor rejected header-only output.
- Correction: Attach the canvas to the document, bring its page forward, use captureStream(0), draw and request the first frame before awaiting recorder start, then request subsequent frames explicitly. Reject output of 1024 bytes or less instead of treating it as usable video.
- Verification: The repaired committed test fixture setup generated actual frames and all six original browser tests passed, including real decode/playback, pause, mute, reduced motion, cleanup and accessibility. No cached substitute test suite was used in this review.
- File: homework01/client/e2e/frontend.spec.js.
- Status: Verified for synthetic browser-test media; this does not establish real footage or a measured 60fps recording.

### AUD-010 - Homework 02 model test assumptions did not match Mongoose behavior

- Date / scope: 2026-12-11, Homework 02 evidence database models.
- Observed failure: Two initial assertions failed: a newly constructed Mongoose document did not yet have `createdAt`, and a ban record without a supplied verification state had no validation error.
- Root cause: The tests expected timestamps to exist before persistence and overlooked the schema's intentional `unverified` default.
- Correction: Assert the schema has timestamps enabled; assert the default is `unverified` and separately reject an unsupported verification label.
- Verification: `npm.cmd test` passed all four model tests; `npm.cmd run check` passed.
- Files: `homework02/server/test/models.test.js`.
- Status: Verified.

### AUD-011 - Initial dashboard tests shared DOM and expected a hidden single page control

- Date / scope: 2026-12-11, Homework 02 frontend tests.
- Observed failure: Three initial dashboard tests failed because prior renders remained in the document, producing duplicate text/headings; a filtered one-page result also incorrectly expected visible pagination text.
- Root cause: Vitest was not configured to run Testing Library cleanup between tests, and the assertion did not match the component's intentional rule to hide pagination when only one page exists.
- Correction: Registered `cleanup` with Vitest `afterEach`, asserted all repeated source labels in the initial list, and checked that pagination is absent for a single-page filtered result.
- Verification: `npm.cmd test` passed all 10 frontend tests; `npm.cmd run build` passed.
- Files: `homework02/client/src/test-setup.js`; `homework02/client/src/components/EvidenceDashboard.test.jsx`.
- Status: Verified.

### AUD-012 - Draft-tool frontend tests did not mock the new write API or count the added registration

- Date / scope: 2026-12-11, Homework 02 consent and WebMCP tests.
- Observed failure: Dashboard tests failed when the new draft definition imported `postJson`, which the existing API mock did not provide. The WebMCP lifecycle test also still expected two registrations after adding the third draft tool.
- Root cause: The test fixtures were not updated alongside the newly added mutating tool.
- Correction: Added a `postJson` mock to the dashboard test module and updated the supported-runtime lifecycle assertion to expect three active tool registrations.
- Verification: `npm.cmd test` passed all 21 client tests; the production build passed. The backend passed 15 tests and startup checks against temporary MongoDB.
- Files: `homework02/client/src/components/EvidenceDashboard.test.jsx`; `homework02/client/src/tools/useEvidenceWebMCP.test.jsx`.
- Status: Verified.

### AUD-013 - A cancelled WebMCP draft invocation could leave its consent prompt pending

- Date / scope: 2026-12-11, Homework 02 draft mutation flow.
- Observed defect: Code review found that the initial consent request did not observe the WebMCP execution `AbortSignal`. A canceled agent call could leave the modal pending and potentially stage a draft if a user approved afterward.
- Root cause: The consent promise was connected to UI button actions but not to the tool invocation's cancellation lifecycle.
- Correction: The consent coordinator now listens for abort and resolves rejection; the tool checks cancellation after consent and after session creation and passes the signal through requests.
- Verification: Frontend tests pass cancellation while the dialog is open, no-write-on-cancel, approval-before-write, missing-consent-UI failure, and session-error failure. `npm.cmd test` passed all 24 current client tests.
- Files: `homework02/client/src/state/ConsentContext.jsx`; `homework02/client/src/state/ConsentContext.test.jsx`; `homework02/client/src/tools/definitions.js`; `homework02/client/src/tools/definitions.test.js`.
- Status: Verified.

### AUD-014 - HW03 API imported a route module that was absent from the scaffold

- Date / scope: 2026-12-11, Homework 03 backend (P07).
- Observed failure: The first `npm.cmd test` run failed during module loading with `ERR_MODULE_NOT_FOUND` for `server/src/routes/chat-routes.js`; the package syntax check alone did not catch this unresolved import.
- Root cause: The initial backend scaffold included the app import/controller but omitted the route module file.
- Correction: Added `chat-routes.js` with the authenticated room, history, message-write, and private Pusher authorization routes.
- Verification: The full backend integration suite then passed. Subsequent route tests also confirmed form-urlencoded Pusher auth, and the final suite includes API auth and replica-set Change Stream coverage.
- Files: `homework03/server/src/routes/chat-routes.js`, `homework03/server/src/app.js`, `homework03/server/test/chat.test.js`.
- Status: Fixed and verified.

### AUD-015 - Several muted and accent text colors failed the contrast threshold

- Date / scope: 2026-12-11, Homework 03 client accessibility (P08).
- Observed failure: The contrast regression measured several small-text/icon pairs below 4.5:1, including room subtitle text at 4.41:1, composer helper text at 3.83:1, message timestamps at 4.08:1, room icon text at 4.11:1, and additional accent pairs.
- Root cause: Muted foreground colors were selected by appearance without calculating relative luminance.
- Correction: Darkened muted helper text, timestamp, accent wordmark, welcome icon, room avatar, lock and chevron foregrounds. Added the exact foreground/background palette pairs to the regression check.
- Verification: `npm.cmd test -- --reporter=dot src/components/Accessibility.test.jsx` passed both tests, including all listed contrast pairs and the axe sign-in scan. The final complete client suite is recorded in the HW03 task plan.
- Files: `homework03/client/src/styles.css`, `homework03/client/src/components/Accessibility.test.jsx`.
- Status: Verified.

### AUD-016 - A drawer regression queried an intentionally hidden navigation landmark

- Date / scope: 2026-12-11, Homework 03 responsive room drawer test (P08).
- Observed failure: Testing Library could not find the room navigation by accessible role while the mobile drawer was closed. The component intentionally sets `aria-hidden` and `inert` in that state.
- Root cause: The test attempted to query hidden content from the accessibility tree instead of inspecting the DOM element's hidden-state attributes.
- Correction: The test locates the drawer by its stable controlled ID, then asserts `aria-hidden`, `inert`, focus entry, Escape-close focus restoration and room switching.
- Verification: `npm.cmd test -- --reporter=dot src/components/ChatWorkspace.test.jsx` passed the interaction and axe checks.
- Files: `homework03/client/src/components/ChatWorkspace.test.jsx`.
- Status: Verified.

## Assignment risks to check during implementation

These are review targets from the PDF, not fabricated incident records.

| Risk | Required implementation contract | Verification still pending |
| --- | --- | --- |
| messages in socket effect dependencies | roomId plus stable dispatch; unbind, unsubscribe, disconnect | Network evidence across 20+ messages, burst, room switch, logout |
| Firebase v8 namespaces | Modular Firebase v10+ client and server token verification | Login, missing/invalid token, private-channel authorization |
| Mongoose callbacks/obsolete flags | Mongoose 8 async APIs and Express 5 error middleware | API success/error integration checks |
| Dead/forbidden UI packages | Native CSS/HTML and minimal supported packages | Dependency and import review |
| Mutating WebMCP tool without approval | Verified requestUserInteraction flow and explicit approval before any mutation | Approve, deny, cancel, error, unsupported browser |
| Signature insert and counter increment as separate writes | Unique signature plus atomic $inc in one transaction | Concurrent duplicate/distinct voters and rollback injection |
| Conflicting WebMCP examples in slides | Check actual supported input schema and client interaction API | Recorded browser/build and real tool lifecycle test |
| Scenario/fixture represented as verified evidence | Provenance plus explicit unknown/synthetic labels | Source review for every factual claim |
| Public Pusher channel mistaken for authenticated transport | Private channels with server token-guarded authorization and room scope | Unauthorized subscription and cross-room tests |

## Future failure template

- Audit ID / date / homework / originating prompt ID:
- Faulty generated suggestion or snippet (redacted if needed):
- Expected behavior and observed failure:
- Root cause:
- Affected file and line or commit:
- Corrected diff or exact implemented contract:
- Verification command/manual steps and actual result:
- Evidence location:
- Status: open / fixed but unverified / verified:
