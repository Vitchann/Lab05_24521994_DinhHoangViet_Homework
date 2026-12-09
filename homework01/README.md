# Homework 01: Telemetry Reels Platform

Build a vertical handcam evidence reel archive with telemetry overlays, player/stage filtering, derived pagination, and an idempotent endorsement counter.

## Current status

The Express 5 / Mongoose 8 backend is implemented in `server/`, with validated models, read APIs, transactional idempotent endorsements, a signed demo identity cookie, simulated seed data, and automated tests. The frontend and production authentication/deployment are still pending. Verified results: 9 unit tests and 13 integration tests passed using real MongoDB 7.0.24 processes. See [test evidence](server/TEST_RESULTS.md).

## Project documents

- [Project rules](project_rule.md): architecture, constraints, and homework-specific contracts.
- [Task decomposition](task_decomposition.md): implementation order, dependencies, and acceptance criteria.
- [Environment template](.env.example): planned public/server variables; contains no real credentials.
- [Prompt log](../Prompt_log.md) and [AI failure audit](../AI_FAILURE_AUDIT.md): shared governance records with homework-specific entries.

## Assignment source

PDF pages 19 and 29 (printed slide 30); supporting pages 7–11 and 22–24. Local reference: `C:/Users/LENOVO/Downloads/Lab 5 Web.pdf`. This external source is not copied into the repository. Assignment claims are not independently verified facts. Follow the user's requested folder and document names instead of copying the slide's single-project repository tree.

## Backend setup

Use Node.js 22.9+ or 24 (tested: 24.18.0, npm 11.16.0). The backend runs independently of homework02 and homework03. There is no frontend build script yet.

From Lab05 in PowerShell:

```powershell
cd homework01/server
npm.cmd ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Edit `server/.env`: set MONGODB_URI, CLIENT_ORIGIN, and DEMO_IDENTITY_SECRET to the generated value. Keep DEMO_IDENTITY_ENABLED=true only for local development. The placeholder secret is intentionally rejected. `.env` is ignored by the root `.gitignore`; examples and the lockfile are versioned. The root homework template documents future public browser configuration; the server reads only `server/.env` when started from `server/`.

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

First read GET /api/v2/reels to receive an HttpOnly, SameSite=Strict signed cookie. Send that same cookie on subsequent writes (`credentials: 'include'` in the future client). Each distinct cookie identity may endorse a reel once. The server generates the random identifier and derives voterHash using HMAC-SHA256 with a domain-separated server secret. Request body UID/hash fields are rejected.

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

React/Vite UI, verified real media/provenance, real voter authentication, browser accessibility/performance checks, and deployment remain pending. No production or hosted demo URL is claimed.
