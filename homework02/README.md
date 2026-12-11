# Homework 02: Agentic WebMCP Evidence & Chat Copilot

Build a human-facing evidence interface and a browser agent interface with three typed tools, explicit consent for staged appeals, and published agent policies.

## Current status

The independent React 19/Vite client and Express 5/Mongoose 8 server foundations are in place. The client has a pure reducer, split state/dispatch contexts, render-derived filtering/pagination and an accessible responsive evidence dashboard connected to the read APIs. Mongoose models for evidence reels/telemetry, sourced ban timeline entries, and appeal drafts enforce validation and provenance fields. Read APIs support pagination/filtering and a 100-per-minute per-IP limit. Backend tests pass against a temporary MongoDB instance; frontend tests and production build pass. Agent tools and the consent-based draft workflow are still in progress. Persistent local MongoDB setup and repeat seeding remain pending.

## Project documents

- [Project rules](project_rule.md): architecture, constraints, and homework-specific contracts.
- [Task decomposition](task_decomposition.md): implementation order, dependencies, and acceptance criteria.
- [Environment template](.env.example): placeholder configuration reference; contains no real credentials.
- [Prompt log](../Prompt_log.md) and [AI failure audit](../AI_FAILURE_AUDIT.md): shared governance records with homework-specific entries.

## Assignment source

PDF pages 20 and 30 (printed slide 31); supporting pages 15–16, 26, and 28. Local reference: `C:/Users/LENOVO/Downloads/Lab 5 Web.pdf`. This external source is not copied into the repository. Assignment claims are not independently verified facts. Follow the user's requested folder and document names instead of copying the slide's single-project repository tree.

## Independent setup (foundation)

1. Use Node.js 22.12 or later.
2. Install the client and server independently with `npm ci` from `client/` and `server/`.
3. Copy `server/.env.example` to `server/.env` and configure `MONGODB_URI`. Copy `client/.env.example` to `client/.env`; `VITE_API_BASE_URL` may remain empty to use the Vite `/api` proxy to `http://127.0.0.1:3002`.
4. Start the API with `npm start` from `server/`, then start the client with `npm run dev` from `client/`.
5. Build the client with `npm run build` from `client/`; run backend checks with `npm run check` from `server/`.

Observed so far: both dependency trees installed, the server syntax check passed, and the client production build passed. API startup against MongoDB remains unverified until a database URI is configured.

## Read API contract

- `GET /api/v2/reels?page=1&limit=20&player=Himass&tournamentStage=...&verificationStatus=simulated`
- `GET /api/v2/reels/:id`
- `GET /api/v2/reels/:id/telemetry`
- `GET /api/v2/ban-timeline?page=1&limit=20&player=...&verificationStatus=...`

Read endpoints reject unknown query parameters and malformed ObjectIds, return 404 for missing reels, and return HTTP 429 after 100 reads per minute per client IP. The current limiter is in-memory and intended for this single-process lab server, not a multi-instance deployment.

A browser with the verified WebMCP API is needed for the agent demo; ordinary browsers must retain the human workflow. No verified ban logs or telemetry have been supplied. Server authorization for persisted drafts must be selected and documented before writes are enabled.

## WebMCP compatibility note

The current Chrome API uses `document.modelContext.registerTool()` with an `AbortSignal`; the React client uses Chrome's documented [`use-webmcp-tool`](https://github.com/GoogleChromeLabs/use-webmcp-tool) lifecycle integration. `navigator.modelContext`, `unregisterTool()`, and `client.requestUserInteraction()` are not part of the current contract. Mutations use an explicit application confirmation dialog instead. Feature probes on Edge 158.0.4370.61 and Chrome 159.0.8154.59 reported no native `modelContext` on secure localhost, so native discovery/execution is BLOCKED on these installed builds. The manual tool panel is a fallback test harness, not a native agent.

References: [Chrome WebMCP guide](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-javascript-tools), [Chrome API updates](https://developer.chrome.com/docs/ai/webmcp/updates).

## Planned verification and deliverables

Follow the acceptance criteria in the task decomposition. Record actual reducer/API/manual/browser evidence and any required concurrency checks. Deliver this homework independently, with environment setup, implemented API/code contract, source provenance, demo instructions, and known limitations. Repository/demo/deployment URLs are pending; none are claimed.
