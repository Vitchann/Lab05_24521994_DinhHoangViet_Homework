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
