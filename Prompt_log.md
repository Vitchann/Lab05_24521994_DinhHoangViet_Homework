# AI Prompt Log

## Purpose and recording rules

Record each meaningful AI request and follow-up with the affected homework, response summary, changed files, verification performed, and unresolved issues. Do not store secrets or confidential source content. Preserve the meaning of prompts; English summaries may be used because technical documentation must be in English. Never label a summary as a verbatim transcript.

The user's request ended mid-sentence at a phrase meaning “Whenever receiving” in the AI recording section. A clarification was requested. The rules below are provisional minimum bookkeeping, not an invented completion of that sentence.

## Entry P-001 — Documentation initialization

- Date: 2026-12-09 (Asia/Saigon).
- Scope: Lab05 root and homework01, homework02, homework03.
- User request (English summary, not verbatim): Inspect the current folder and Git repository, preserve existing source, create/update project rules, task decomposition, README files, root prompt/audit logs and gitignore; use the specified stack, pure reducer/split contexts, no derived-state effects, English technical documents, explicit acceptance criteria, and honest verification.
- Input evidence: The user-supplied local Lab 5 Web.pdf, 34 physical pages; homework specifications on pages 19–21 and detailed contracts on pages 29–31.
- Initial inspection: The Lab05 directory was empty, with no existing files or source. Git status and root discovery reported that this directory was not a Git repository. No repository was initialized and no commit was made.
- AI work: Created the requested management documents and one placeholder-only .env.example per homework. Kept each homework independent; added source references, technical constraints, task dependencies, and verification requirements. Did not implement application code or configure external services.
- Decisions: Prefer the page-19 PATCH endorsement route while documenting the page-29 POST discrepancy; require a transaction for signature-plus-counter consistency; verify actual WebMCP API before implementation; use authenticated private chat channels.
- Verification: Python checks passed for 15 nonempty files, English technical prose, valid local links, and 37 unchecked tasks with valid ordered dependencies. Twelve gitignore cases passed in a temporary Git repository; Lab05 was not initialized. Application builds, reducer/API tests, browser performance, accessibility scores, concurrency, and deployment have not been run because application code does not exist.
- Open issue: The remainder of the user's AI-recording instruction is pending clarification.
- Status: Documentation initialization only; all implementation checkboxes remain unchecked.

## Future entry template

- Prompt ID / date / homework:
- User request (verbatim in English, or clearly labeled English summary):
- Relevant source files and constraints:
- AI response and proposed changes:
- Accepted, rejected, or manually corrected suggestions:
- Changed files and commit, if available:
- Verification procedure and observed result:
- Related failure audit IDs:
- Remaining limitations and next action:

## P01 - Homework 01 backend implementation

- Date: 2026-12-09 (Asia/Saigon).
- Translation: Full English translation of the user's request follows.

Continue implementing Lab05, focusing on the homework01 folder.

Before implementation:

- Read homework01/project_rule.md.
- Read homework01/task_decomposition.md.
- Inspect the current source code and Git status.
- Translate this entire prompt into English and append it to Lab05/Prompt_log.md with Prompt ID P01.

### Objective

Build the backend for Homework 01: Telemetry Reels Platform using Express 5 and Mongoose 8.

### Requirement 1: Initialize the backend

Organize the source code into a simple structure containing models, routes, controllers, services, middleware, and config.

Configure the MongoDB connection using environment variables.

Create .env.example and ensure that .env is not committed.

### Requirement 2: Database models

Build the EvidenceReel model with these fields:

- title
- description
- videoUrl
- player
- tournamentStage
- fps
- verticalRecoilDeg
- syncOffsetMs
- endorsements
- sourceUrl
- timestamps

Apply appropriate validation. Endorsements must be a Number with a default value of 0.

Build the AppealSignature model with:

- reelId
- voterHash
- timestamps

Create a compound unique index on reelId and voterHash to prevent duplicate signatures.

### Requirement 3: REST APIs

Implement these endpoints:

- GET /api/v2/reels
- GET /api/v2/reels/:id
- GET /api/v2/reels/:id/telemetry
- PATCH /api/v2/reels/:id/endorse

Support retrieving reels, filtering by player and tournament stage, validating ObjectIds, and handling missing data.

### Requirement 4: Idempotent atomic endorsement

Ensure that each voter can endorse the same reel only once.

Use the compound unique index and MongoDB atomic $inc.

Do not use read-modify-write to increment endorsements.

A duplicate signature must return HTTP 409 without increasing endorsements.

Use a MongoDB transaction to synchronize AppealSignature creation and counter increment when the database supports it.

Determine voterHash on the backend from authenticated identity. If authentication is not yet available, implement a demo identity mechanism with its security limitations clearly documented; do not trust an arbitrary UID from the request body.

The document's Code Contract mentions POST /api/v2/reels/:id/signatures. This endpoint may be supported by reusing the same endorsement service, without duplicating business logic.

### Requirement 5: Seed data

Create a seed script for a few evidence reels belonging to Himass and TanVuu.

If verified real video and telemetry are unavailable, use demo data labeled simulated or unverified.

Do not fabricate sources, events, or esports-related conclusions.

### Requirement 6: Testing

Write tests for:

- Successful GET reels.
- Invalid ObjectId.
- Reel not found.
- Successful endorsement.
- Duplicate endorsement returning HTTP 409.
- Concurrent endorsements from different voters.
- Concurrent requests from the same voter.

Check that the final counter is accurate.

Do not claim integration tests passed without connecting to real MongoDB or an equivalent test environment.

### Requirement 7: Completion

Update README.md, task_decomposition.md, and AI_FAILURE_AUDIT.md if any AI errors are discovered.

Run backend checks and all available tests.

Create a Git commit:

feat(hw01): implement telemetry reels API and idempotent endorsements

Do not change files in homework02 or homework03.

Report in Vietnamese what was completed, test results, the Git commit hash, and any manual configuration the user needs to perform.

### Initial inspection and execution record

- Read Homework 01 rules, task decomposition, README, environment template, and the existing root logs before implementation.
- No application source exists yet. Git reports that Lab05 is not a repository; initialize it to fulfill the requested commit.
- Available runtime: Node.js v24.18.0, npm 11.16.0. No mongod command was found; Docker daemon was unavailable at initial inspection.
- Implementation and verification results will be appended after actual execution.

### P01 implementation and verification results

- Implemented `homework01/server` with config/models/routes/controllers/services/middleware, standalone manifests and lockfile, placeholder environment configuration, read/filter/telemetry APIs, PATCH endorsement and a shared-service POST alias.
- Implemented a signed HttpOnly demo cookie identity generated by the server, with HMAC-SHA256 voter hashing, body identity rejection, explicit demo limitations, and a production guard.
- Signature creation and atomic $inc run in one transaction behind a unique compound index. No unsupported-database two-write fallback exists.
- Added three labeled simulated fixtures with null source/video URLs and a non-destructive seed script.
- Final observed verification: syntax checks passed, 9 unit tests passed, and 13 integration tests passed against real MongoDB 7.0.24 replica-set/standalone processes. Included final counter/signature assertions for concurrency, rollback, missing reels, and duplicates; real seed CLI and server-entrypoint smoke tests also passed.
- Dependency verification: `npm ls mongodb` confirms overridden driver 6.22.0. `npm audit --omit=dev --json` still exits 1 for two affected dependency entries representing the SRV advisory; explicit mongodb:// hosts are enforced as its documented workaround. The audit is not reported as passed.
- Updated Homework 01 README, environment examples, task progress, and test evidence. UI-dependent tasks remain unchecked.
- Actual findings/fixes are recorded as AUD-003 and AUD-004 in AI_FAILURE_AUDIT.md. npm cache permissions required approved escalated dependency commands; no application test failure was hidden.
- Git: initialized the previously absent repository for this requested commit. Stage only `.gitignore`, root AI records, and Homework 01; sibling homework files are excluded and their content hashes are checked for preservation. Commit subject: `feat(hw01): implement telemetry reels API and idempotent endorsements`.
- Manual setup remains: configure a persistent replica set/Atlas using an explicit-host URI, create local server/.env, set a random demo secret and allowed client origin, then seed/start. Real authentication and production deployment are pending.
