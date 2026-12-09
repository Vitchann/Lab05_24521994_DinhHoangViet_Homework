# Homework 03 Task Decomposition

Build two isolated real-time chat rooms with Firebase Google sign-in, token-verified API access, MongoDB Change Streams, Pusher, accessible responsive layout, and production deployment.

Source: PDF pages 21 and 31 (printed slide 32); supporting pages 13–14, 25–27, and 32.

## Progress policy

All implementation tasks are pending. Documentation scaffolding does not complete an application task. Dependencies refer to task IDs in this file; no sibling homework is a dependency. Record real verification evidence before changing `[ ]` to `[x]`.

| Progress / ID | Task | Dependencies | Acceptance criteria |
| --- | --- | --- | --- |
| [ ] HW03-01 | Scaffold independent chat client and server | None | Requested stack installs/builds/starts independently; dependency versions and placeholder environment configuration are documented. |
| [ ] HW03-02 | Implement room state and split contexts | HW03-01 | Pure reducer handles room selection/history/message deduplication without side effects; dispatch context stays stable and derived UI has no synchronization effects. |
| [ ] HW03-03 | Configure modular Google authentication | HW03-01 | Login/logout use modular Firebase APIs, token acquisition works, errors are accessible, and no service-account secret enters the client build. |
| [ ] HW03-04 | Implement token guard and room authorization | HW03-03 | Missing/invalid tokens receive 401 before database writes or private-channel authorization; allowed-room checks reject unauthorized access and sender identity comes from the token. |
| [ ] HW03-05 | Implement message schema and scoped REST API | HW03-04 | Both allowed rooms have validated messages and history; IDs/timestamps are stable, invalid input is rejected, and request-provided privileged roles are ignored/rejected. |
| [ ] HW03-06 | Implement resilient Change Stream fanout | HW03-05 | Replica-set insert events publish only to the matching private room channel; stream errors/recovery and shutdown close are tested without duplicate live watchers. |
| [ ] HW03-07 | Implement room subscription lifecycle | HW03-02, HW03-04, HW03-06 | Pusher hook uses roomId/stable dispatch; teardown unbinds, unsubscribes, and disconnects; messages/draft edits do not reconnect the socket. |
| [ ] HW03-08 | Integrate history and live messages | HW03-05, HW03-07 | History/event races deduplicate by _id, stale room fetches abort, late events cannot cross rooms, and sign-out removes protected live access. |
| [ ] HW03-09 | Verify concurrency and socket hygiene | HW03-08 | Retain evidence of one steady-state WebSocket across 20+ messages and 50 messages/2s; repeated room changes/remount/logout leave no stale subscriptions or cross-room delivery. |
| [ ] HW03-10 | Implement responsive accessible drawer | HW03-08 | Container queries switch at 600px; toggle exposes aria-expanded/aria-controls, focus works, polite announcements avoid replaying history, targets and contrast meet lab requirements. |
| [ ] HW03-11 | Measure accessibility and complete error review | HW03-09, HW03-10 | Lighthouse Accessibility is at least 95 under recorded conditions; keyboard/manual checks pass and network/auth errors are handled without exposing secrets. |
| [ ] HW03-12 | Prepare deployment configuration | HW03-11 | Document HTTPS/WSS URLs, explicit CORS origins, Firebase authorized domains, service credentials, replica-set DB and Pusher private-channel setup; verify ignore rules before staging. |
| [ ] HW03-13 | Deploy and smoke-test production | HW03-12 | Actual client/API URLs work; two browser sessions in both rooms prove token rejection, isolation, delivery, refresh/history, logout, and one active steady-state socket. |
| [ ] HW03-14 | Complete submission and AI audit | HW03-13 | README contains reproducible commands, real deployment/repository links, measured evidence and limitations; code contract and AI failure log are complete without invented results. |

## Verification evidence

No implementation checks have run. For each completed task, append its ID, date, changed files/commit if available, exact command or manual procedure, observed result, and evidence location. Record failures as failures; do not substitute planned checks for observed results.
