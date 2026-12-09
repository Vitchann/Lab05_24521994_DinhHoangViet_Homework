# Homework 03: Multi-Room Real-Time Chat & Production Deploy

Build two isolated real-time chat rooms with Firebase Google sign-in, token-verified API access, MongoDB Change Streams, Pusher, accessible responsive layout, and production deployment.

## Current status

Documentation and a placeholder environment template only. There is no client/server implementation, package manifest, lockfile, executable script, tested demo, or deployment in this folder yet. Installation and runtime behavior have not been verified.

## Project documents

- [Project rules](project_rule.md): architecture, constraints, and homework-specific contracts.
- [Task decomposition](task_decomposition.md): implementation order, dependencies, and acceptance criteria.
- [Environment template](.env.example): planned public/server variables; contains no real credentials.
- [Prompt log](../Prompt_log.md) and [AI failure audit](../AI_FAILURE_AUDIT.md): shared governance records with homework-specific entries.

## Assignment source

PDF pages 21 and 31 (printed slide 32); supporting pages 13–14, 25–27, and 32. Local reference: `C:/Users/LENOVO/Downloads/Lab 5 Web.pdf`. This external source is not copied into the repository. Assignment claims are not independently verified facts. Follow the user's requested folder and document names instead of copying the slide's single-project repository tree.

## Planned independent setup

1. Implement this homework's own `client/` (React 19 + Vite) and `server/` (Express 5 + Mongoose 8), with package manifests and lockfiles under this folder.
2. Select a supported Node.js release compatible with the chosen packages and record the exact version.
3. Use this folder's `.env.example` to populate local `server/.env` and `client/.env` separately. Keep only public VITE-prefixed values in the client; never copy server secrets into the browser environment.
4. Configure this homework's own database and any external services, then install from its own lockfiles.
5. Once scripts exist and have been run, replace this planned procedure with exact install, start, build, and test commands and expected ports. Do not run nonexistent npm scripts as if setup were complete.

Requires independently configured MongoDB replica set/Atlas, Firebase project with Google sign-in, Pusher application/private-channel authorization, and client/API hosting. No external services have been configured and no deployment has been performed.

## Planned verification and deliverables

Follow the acceptance criteria in the task decomposition. Record actual reducer/API/manual/browser evidence and any required concurrency checks. Deliver this homework independently, with environment setup, implemented API/code contract, source provenance, demo instructions, and known limitations. Repository/demo/deployment URLs are pending; none are claimed.
