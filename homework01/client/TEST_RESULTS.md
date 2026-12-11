# Homework 01 Frontend Verification

- Date: 2026-12-09 (Asia/Saigon), prompt P02.
- Runtime: Windows, Node.js 24.18.0, npm 11.16.0.
- Installed: React/react-dom 19.3.1, Vite 7.3.8, plugin-react 5.2.0, Vitest 4.1.12, jsdom 27.4.0, Playwright 1.65.2, axe Playwright 4.14.1.
- Browser: installed Google Chrome, HeadlessChrome/158.0.0.0. Desktop 1280x900; mobile viewport 390x844 (desktop Chrome emulation, not a physical phone).
- Full-stack harness: Vite port 5174; existing Express 5 API port 3101; real temporary MongoDB 7.0.24 replica set. Eight explicitly simulated browser records; two reference a generated silent VP8 WebM labeled SYNTHETIC TEST VIDEO / Not player footage. No production database or credentials used.

## Final executed checks

| Command / working directory | Observed result |
| --- | --- |
| npm.cmd run build / client | PASS, 39 modules, approximately 1.10 seconds. HTML 0.62 kB; CSS 12.91 kB (gzip 3.55 kB); JavaScript 238.45 kB (gzip 74.20 kB). |
| npm.cmd test / client | PASS, 12 tests, 0 failures/skips. |
| npm.cmd run test:e2e / client | PASS, all 6 tests, 0 failures/skips, final run 24.8 seconds. |
| npm.cmd run test:all / server | PASS, syntax + 9 unit + 13 real MongoDB integration tests after adding the frontend. |

Initial sandboxed Vite/esbuild commands failed on parent-directory read permissions; approved execution outside that sandbox succeeded. The sandbox failure is not described as a passing build.

## React test evidence

The twelve tests cover immutable reducer updates, derived filtering/page bounds, FPS classification boundaries, server-confirmed counters, credentialed/abortable multipage API retrieval, dispatch-only context render isolation with programmatic Profiler instrumentation, abort on provider unmount, dashboard/filter/theme behavior, success/409/503 feedback without double increments, ratio >= 0.75 autoplay and below-threshold pause, observer disconnect and queued-callback suppression, rejected/late play promises, and reduced motion/manual/mute behavior. These DOM tests mock media APIs and IntersectionObserver; actual playback is separately verified below.

## Browser test evidence

1. Dashboard: six of eight records on page one, two on page two; exact player/stage filters reset page; light/dark theme and keyboard skip-to-main work.
2. Actual API: a signed-cookie PATCH returns 200 and updates the displayed count from the server; the same cookie/reel returns 409 and keeps the count unchanged. A separately injected 503 shows an error without increasing the count.
3. Real media: Chrome decodes the synthetic WebM; visibility starts playback, partial visibility below the 0.75 threshold pauses, the next visible card plays, manual play/pause and mute work. Instrumented native observer ownership drops from two active observers to zero when switching views; the removed playing video is paused.
4. Reduced motion: automatic playback remains off and computed marquee animation is none; missing-footage records remain explicitly labeled.
5. Accessibility/mobile: no horizontal overflow at 390x844; enabled buttons/selects are at least 44x44 CSS pixels; axe reports zero violations for selected wcag2a/wcag2aa/wcag21aa/wcag22aa rules in dark/light dashboard and reels. Reviewed desktop/light/mobile/video screenshots visually.
6. Failures/empty: injected failed reads produce an accessible alert, Refresh recovers via the real API, and an explicitly controlled empty read displays an empty state.

Autoplay tests use `--autoplay-policy=no-user-gesture-required` to check viewport/lifecycle behavior independently of browser permission heuristics. Rejection is deliberately exercised in the React tests; ordinary browsers may require manual Play. The boundary probe temporarily disables scroll snap solely to hold a card below 75%; production CSS retains mandatory snapping, restored before the rest of the browser test.

## Generated artifacts

Ignored paths under client/.cache/: `screenshots/` (seven PNG captures listed in README), `playwright-report/`, `playwright-results/` (failure traces when present), `synthetic.webm`, and `navigation-metrics.json`. These are test artifacts, not verified esports evidence.

The final navigation timing recorded DOMContentLoaded at 383.5 ms on the development server at 1280x900. This is one local observation, not a production load/performance guarantee. No 60fps playback rate was measured or asserted; the synthetic recording uses approximately 15 frames/second with unrelated simulated HUD metrics.

## Corrected failures and limitations

Early media tests failed because the fixed test clip was stored under .cache and Express sendFile ignored dot paths. The test server now allows that specific fixed clip, never arbitrary dot-file browsing. The initial test also assumed the media records were first despite the real API sorting newest-first; it now locates the actual media card before scrolling. Intermediate autoplay checks were intermittent; controlled browser autoplay permission makes the intended lifecycle check explicit. See AUD-005/AUD-006 in the root AI audit; earlier failures are not hidden by the final passing run.

- BLOCKED: no real authorized media/telemetry/provenance has been supplied; no real 60fps benchmark or esports conclusion is verified.
- BLOCKED: manual React DevTools extension capture and full screen-reader/cross-browser testing were not available. Programmatic state isolation, selected axe rules, keyboard skip navigation, layout, and controls were verified.
- BLOCKED: persistent production credentials, hosting and real identity authentication remain unconfigured. Local demo cookies are not one-person-one-vote authentication.
- The pre-existing backend driver advisory/URI mitigation remains documented in server/TEST_RESULTS.md and README. This frontend verification does not claim a clean backend dependency audit.

## Follow-up verification: 2026-12-11

- Preserved the existing uncommitted UI simplification. Corrected stale stage selection after a data refresh, missing visible-tab playback resumption, and the synthetic recording's unreliable frame delivery.
- Two new React regressions failed against the old reducer/playback code and passed after the fixes. Final React result: 14 passed, zero failed/skipped.
- Production build passed. The original six-test Chrome suite passed with its repaired fixture recorder, not a copied/cache-only test suite. Backend regression checks also passed: 9 unit and 13 real MongoDB integration tests.
- npm audit --omit=dev reported zero frontend production dependency findings. The backend audit remains non-clean as recorded in server/TEST_RESULTS.md.
- Technical root causes and corrections are recorded in AUD-007 through AUD-009. No new user prompt was added to Prompt_log.md.
