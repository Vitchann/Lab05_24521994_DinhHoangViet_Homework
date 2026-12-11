# Homework 01 Backend Verification

- Date: 2026-12-09 (Asia/Saigon); prompt ID: P01.
- Platform: Windows / PowerShell; Node.js v24.18.0; npm 11.16.0.
- Installed packages: Express 5.3.0, Mongoose 8.24.13, MongoDB driver 6.22.0 (explicit override), cors 2.8.6, supertest 7.3.2, mongodb-memory-server 10.4.3.
- Database: real MongoDB binary 7.0.24. The harness started a one-member wiredTiger replica set and a separate standalone server, using temporary data directories and a randomly named test database. It did not mock MongoDB transactions, the unique index, or $inc.

## Executed checks

Working directory: `homework01/server`.

| Command | Observed outcome |
| --- | --- |
| npm.cmd run check | Exit 0; syntax checks passed for src, scripts, and test JavaScript. |
| npm.cmd test | Exit 0; 9 passed, 0 failed, 0 skipped. |
| npm.cmd run test:integration | Exit 0; 13 passed, 0 failed, 0 skipped. |
| npm.cmd run test:all | All three preceding checks passed against the final driver override. |
| npm.cmd ls mongodb | Exit 0; Mongoose uses overridden 6.22.0; the test harness uses deduplicated 6.22.0. |
| npm.cmd audit --omit=dev --json | Exit 1; two critical affected dependency entries (mongodb and mongoose), representing the remaining SRV advisory. Not a passing security audit. |

## Unit checks (9 passed)

1. Reject missing database config, weak demo secrets, and production demo mode.
2. Reject SRV connection strings and experimental timeoutMS.
3. Parse exact filters and bounded pagination; reject injection-shaped/unsupported query input.
4. Validate metrics, counters, URLs, and verification metadata.
5. Declare the compound unique signature index and validate hashes.
6. Reject malformed ObjectIds without touching the database.
7. Reject unsigned/tampered identity, body-supplied UID, and disallowed write Origin.
8. Refuse writes when demo identity is disabled and real auth is not configured.
9. Handle malformed JSON and unknown routes with safe JSON errors.

## Integration checks (13 passed)

1. GET list, combined player/stage filters, empty results, pagination, and invalid query rejection.
2. GET detail and telemetry, including units and simulated labels.
3. Invalid ObjectIds return 400 on required ID routes; persisted count stays zero.
4. Missing reels return 404; attempted signature is rolled back.
5. PATCH succeeds once; retry and POST alias return 409 with count/signature total 1.
6. POST alias succeeds once and PATCH retry conflicts, using the same service.
7. Twelve distinct cookie identities endorse concurrently: 12 responses with 200, final counter 12, signature total 12.
8. Twelve same-cookie requests race: one response with 200, eleven with 409, final counter 1, signature total 1.
9. Tampered cookie, forged UID body, and disallowed Origin leave counter/signature total zero.
10. Injected failure after real signature insertion but before counter mutation returns 500; transaction rolls back both writes. Restored service retry succeeds with counter/signature total 1.
11. Real seed CLI runs twice, preserves existing endorsement count, and leaves three simulated fixtures without duplicates.
12. Actual server entrypoint starts with the test replica set, serves a real HTTP GET successfully, and the child process is stopped.
13. Real standalone MongoDB lacks transaction support; HTTP endorsement returns 503 with zero signatures/increments.

The rollback check injects only the counter-operation failure. The surrounding signature write and MongoDB transaction are real, and post-failure totals are queried from MongoDB.

## Limitations and dependency finding

No persistent user database was configured. The tests establish backend behavior in the local MongoDB harness, not a production deployment or authenticated one-person-one-vote guarantee. UI, real media, browser performance, and accessibility measurements remain unimplemented/unmeasured.

The [SRV driver advisory](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) still affects the installed driver package. The application enforces its documented standard mongodb:// explicit-host workaround, with a unit check. The driver override addresses the separate [timeout reply advisory](https://github.com/advisories/GHSA-77w5-j825-v4qm). Neither the test result nor this mitigation is described as a clean npm audit.

## Follow-up verification: 2026-12-11

The unchanged backend passed syntax checks, 9 unit tests, and 13 integration tests against real temporary MongoDB 7.0.24 replica-set/standalone processes. No persistent database or production credentials were configured by this check.

The production dependency audit still exits 1 with two affected package entries (mongodb and mongoose). It now lists both the existing SRV advisory and [GHSA-c5cf-gf4q-92vj](https://github.com/advisories/GHSA-c5cf-gf4q-92vj), an OIDC token-handling advisory. The latter concerns configurations combining OIDC callbacks with ENVIRONMENT properties; this application does not configure OIDC callbacks. The SRV connection restriction remains enforced. This records the finding and its applicability, not an upgrade or a clean audit.
