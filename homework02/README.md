# Homework 02: Agentic WebMCP Evidence & Chat Copilot

Build a human-facing evidence interface and a browser agent interface with three typed tools, explicit consent for staged appeals, and published agent policies.

## Current status

The independent React 19/Vite client and Express 5/Mongoose 8 server are implemented. The client has a pure reducer, split state/dispatch contexts, derived filtering/pagination, an accessible evidence dashboard, and three typed tools. Draft staging uses an explicit review dialog and a server-issued demo session. Models preserve source provenance and verification labels; APIs include filtering, pagination and a 100-per-minute per-IP read limit. The latest backend suite passed 15 tests against temporary MongoDB; the frontend suite passed 25 tests, including axe on the dashboard fallback state, and production build passed. Native WebMCP discovery is unavailable in installed browsers; persistent local MongoDB is not configured.

## Project documents

- [Project rules](project_rule.md): architecture, constraints, and homework-specific contracts.
- [Task decomposition](task_decomposition.md): implementation order, dependencies, and acceptance criteria.
- [Environment template](.env.example): placeholder configuration reference; contains no real credentials.
- [Prompt log](../Prompt_log.md) and [AI failure audit](../AI_FAILURE_AUDIT.md): shared governance records with homework-specific entries.

## Assignment source

PDF pages 20 and 30 (printed slide 31); supporting pages 15–16, 26, and 28. Local reference: `C:/Users/LENOVO/Downloads/Lab 5 Web.pdf`. This external source is not copied into the repository. Assignment claims are not independently verified facts. Follow the user's requested folder and document names instead of copying the slide's single-project repository tree.

## Independent setup

1. Use Node.js 22.12 or later.
2. Install the client and server independently with `npm ci` from `client/` and `server/`.
3. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` and generate a random server-only `DEMO_IDENTITY_SECRET` of at least 32 characters. For PowerShell, generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Copy `client/.env.example` to `client/.env`; `VITE_API_BASE_URL` may remain empty to use the Vite `/api` proxy to `http://127.0.0.1:3002`.
4. From `server/`, run `npm run seed`, then `npm start`. From `client/`, run `npm run dev`.
5. Build the client with `npm run build` from `client/`; run backend checks and tests with `npm run check` and `npm test` from `server/`; run frontend tests with `npm test` from `client/`.

Observed verification: both dependency trees installed; frontend production build and Vite dev-server startup passed; backend syntax checks and server-entrypoint startup passed; 15 backend tests passed against temporary MongoDB; 25 frontend tests passed. The production bundle includes `llms.txt` and `robots.txt`. Persistent local database setup remains unverified.

## Read API contract

- `GET /api/v2/reels?page=1&limit=20&player=Himass&tournamentStage=...&verificationStatus=simulated`
- `GET /api/v2/reels/:id`
- `GET /api/v2/reels/:id/telemetry`
- `GET /api/v2/ban-timeline?page=1&limit=20&player=...&verificationStatus=...`

Read endpoints reject unknown query parameters and malformed ObjectIds, return 404 for missing reels, and return HTTP 429 after 100 reads per minute per client IP. The current limiter is in-memory and intended for this single-process lab server, not a multi-instance deployment.

Draft endpoints:

- `GET /api/v2/demo-session` issues a signed, HttpOnly, SameSite=Strict demo cookie in development.
- `GET /api/v2/appeal-drafts` returns only drafts belonging to that demo session.
- `POST /api/v2/appeal-drafts` requires that cookie, the configured same-origin request, and the explicit `X-Human-Consent: approved` marker emitted only after the UI approval dialog.

This demo identity is not real user authentication: any local visitor can request a session. The server refuses demo sessions and draft writes when `NODE_ENV=production`; use real authentication and authorization before any public deployment. The consent header is part of the demo contract, not proof against a caller deliberately bypassing the UI. No verified ban records or telemetry have been supplied.

## WebMCP compatibility note

The current Chrome API uses `document.modelContext.registerTool()` with an `AbortSignal`; the React client uses Chrome's documented [`use-webmcp-tool`](https://github.com/GoogleChromeLabs/use-webmcp-tool) lifecycle integration. `navigator.modelContext`, `unregisterTool()`, and `client.requestUserInteraction()` are not part of the current contract. Mutations use an explicit application confirmation dialog instead. Feature probes on Edge 158.0.4370.61 and Chrome 159.0.8154.59 reported no native `modelContext` on secure localhost, so native discovery/execution is BLOCKED on these installed builds. The manual tool panel is a fallback test harness, not a native agent.

References: [Chrome WebMCP guide](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-javascript-tools), [Chrome API updates](https://developer.chrome.com/docs/ai/webmcp/updates).

## Human and agent contract

The published [agent directory](/llms.txt) lists the tools, schemas, APIs and safety limitations; [robots policy](/robots.txt) is a crawler hint and grants no access control. The same API and tool contract is implemented in code:

| Human interface | Agent interface | Behavior |
| --- | --- | --- |
| Filter and inspect evidence cards | `queryEvidenceTelemetry({ reelId })` | Read-only telemetry, provenance and verification status. |
| Inspect a player's source-labeled timeline | `compareBanTimeline({ player })` | Read-only timeline; missing entries are not evidence of an event. |
| Review a proposed draft in the approval dialog | `draftCommunityAppeal({ title, body, evidenceReelIds })` | A private, unverified demo draft is staged only after explicit approval; cancel/abort makes no write. |

Tool and source text is untrusted content and is displayed as text. In the current environment, the agent side can be exercised only through the clearly labeled manual test panel. The native browser agent demonstration is blocked because installed browsers do not expose `document.modelContext`.

## Local demo walkthrough

1. Start MongoDB and configure the server environment, then run the seed script and start the API as described above. Seed entries are simulated fixtures.
2. Start Vite and open the evidence dashboard. Filter the fixtures by player and verification label; inspect the empty timeline caveat and source labels.
3. In Agent tools, run `queryEvidenceTelemetry` using a displayed reel ID and `compareBanTimeline` for a displayed player. The manual panel reuses the actual tool handlers but is not native WebMCP.
4. Select `draftCommunityAppeal`, submit a draft with a displayed evidence ID, and inspect the exact content in the approval dialog. Cancel to verify no staging; repeat and approve to see the private demo result. This is not published and the demo cookie is not authentication.

Automated test and browser capability evidence is recorded in [task decomposition](task_decomposition.md). Native WebMCP and persistent local MongoDB remain blocked/unverified, so do not report those as passing integrations.

## Planned verification and deliverables

Follow the acceptance criteria in the task decomposition. Record actual reducer/API/manual/browser evidence and any required concurrency checks. Deliver this homework independently, with environment setup, implemented API/code contract, source provenance, demo instructions, and known limitations. Repository/demo/deployment URLs are pending; none are claimed.
