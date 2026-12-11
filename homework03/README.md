# Homework 03: Multi-Room Real-Time Chat

An independent two-room chat client and API for the Lab 05 assignment. The client uses React 19, Vite, Firebase modular sign-in and Pusher Channels. The API uses Express 5, Mongoose 8, Firebase Admin token verification, and MongoDB Change Streams.

## Project layout

- `client/`: independent React/Vite app, Firebase browser configuration, and Pusher client lifecycle.
- `server/`: independent Express/Mongoose API, Firebase Admin verification, private channel authorization, and Change Stream fanout.
- `client/.env.example`, `server/.env.example`: separate templates; all secrets are server-only.
- [Project rules](project_rule.md), [task decomposition and verification evidence](task_decomposition.md), [Prompt log](../Prompt_log.md), [AI failure audit](../AI_FAILURE_AUDIT.md).
- Repository: [Vitchann/Lab05_24521994_DinhHoangViet_Homework](https://github.com/Vitchann/Lab05_24521994_DinhHoangViet_Homework). No production deployment URL is available yet.

## Rooms

- `community-appeal-hub` — Community Appeal Hub (`#JusticeForHimassTanVuu`)
- `hen-ho-nhung-khong-yeu` — Hen Ho Nhung Khong Yeu (Khiem & Huong Giang)

Room IDs are an explicit server allowlist. Any verified account may join either assignment room; this lab does not define a per-user membership table. The examples above name the assignment's rooms; the application does not seed claims or messages about real events or people.

## Local setup

Use Node.js 22.12 or later. This app needs MongoDB running as a replica set because MongoDB Change Streams do not work on a standalone server.

1. Start a local replica set, for example `mongod --dbpath <local-data-directory> --replSet rs0`, then run `rs.initiate()` once in `mongosh`. An independently configured Atlas replica-set URI can also be used.
2. Copy `server/.env.example` to `server/.env`. Fill in `MONGODB_URI`, `CLIENT_ORIGIN`, Firebase Admin project ID/client email/private key, and Pusher app ID/key/secret/cluster. In the private key, encode line breaks as `\n`. Never put the Admin private key in the client environment.
3. Copy `client/.env.example` to `client/.env`. Set the public Firebase Web app values, public Pusher key/cluster, and `VITE_API_BASE_URL=http://127.0.0.1:3003`. `VITE_*` settings are public browser values.
4. Enable Google as a Firebase Authentication provider and allow the local browser host in Firebase Authorized Domains. Configure the Pusher app's cluster to match both environment files.
5. Run `npm ci` separately from `server/` and `client/`.
6. Run `npm start` in `server/`; in another terminal run `npm run dev` in `client/` and open the printed Vite URL.

The client has no message seed. New rooms display their empty state. Messages created during API integration tests exist only in temporary test databases.

## API contract

All endpoints except the health probe require `Authorization: Bearer <Firebase ID token>`:

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Process health probe; does not disclose service configuration. |
| `GET /api/rooms` | Return the two allowed rooms. |
| `GET /api/rooms/:roomId/messages?page=1&limit=50` | Return room-scoped, oldest-first page of message history. |
| `POST /api/rooms/:roomId/messages` | Persist `{ "text": "..." }`; identity and role are derived from the verified token. |
| `POST /api/pusher/auth` | Verify token and room allowlist, then sign a `private-room-<roomId>` subscription. |

Writes persist before broadcasting. A single server-owned Change Stream filters inserts to allowed rooms and publishes `chat-message` to the matching private Pusher channel. Client history and incoming events merge by stable MongoDB `_id`. The REST server and Change Stream each validate the room scope.

## Checks run

- `server/`: `npm.cmd test` — 10 tests passed against temporary one-node MongoDB replica sets; includes actual server-entrypoint health smoke, token/write validation, pagination, private-channel authorization, 50 rapid Change Stream inserts, stream recovery/shutdown, and transient delivery retry. `npm.cmd run check` passed.
- `client/`: `npm.cmd test` — 10 tests passed across 5 files; includes reducer deduplication and sign-out clearing, token headers, mocked Pusher room-switch/StrictMode cleanup, keyboard drawer/room-switch history cleanup, axe WCAG 2.1 A/AA scans, and selected 4.5:1 contrast pairs. `npm.cmd run build` passed.
- JSDOM prints a harmless `HTMLCanvasElement.getContext()` diagnostic from axe. It does not fail the test run.
- These tests do not verify an actual Firebase project, Pusher service, production browser WebSocket count, Lighthouse result, or deployment.

## Render deployment

The repository-root `render.yaml` defines only this homework's API web service and static client. Create a Render Blueprint from the repository and provide the prompted environment values. The Blueprint wires `CLIENT_ORIGIN` and `VITE_API_BASE_URL` to the two Render service URLs; it never stores credentials in Git.

Before deployment:

1. Create a MongoDB Atlas replica-set cluster and a database user. Set `MONGODB_URI` to its TLS connection string. Allow the Render service's outbound traffic in Atlas Network Access; restrict the database user to the required database.
2. Provide Firebase project ID, service-account email, and a newly generated private key. The service-account key previously pasted into chat must be revoked and replaced; do not reuse it for deployment. Encode key line breaks as `\n` in the `FIREBASE_PRIVATE_KEY` value.
3. Provide the Pusher Channels app ID, key, secret, and cluster. The Blueprint keeps `PUSHER_SECRET` server-side; `VITE_*` variables are public build-time configuration.
4. After Render assigns the static site's URL, add its hostname (without scheme or port) to Firebase Authentication's authorized domains.
5. Check `/api/health`, sign in, load both rooms, send a message, and verify delivery from a second browser before recording a deployed URL as accepted evidence.

Both services use Render's Free plan for a lab demo. The API may sleep after 15 minutes without traffic, so this configuration is not always-on production hosting. A continuously available production demo needs an always-on API plan.

## Screenshot guide

Capture these screens only after supplying valid services and signing in; do not use generated or simulated chat as real activity.

1. **Sign-in:** the Google sign-in card with browser URL visible; no credentials or tokens in the image.
2. **Desktop, first room:** Community Appeal Hub selected, room heading, connection status, message history, and composer visible.
3. **Desktop, second room:** Hen Ho Nhung Khong Yeu selected, showing that its history belongs to its own room.
4. **Mobile navigation:** at a viewport no wider than 600px, capture the closed room drawer and the open drawer. Include the controlling button's expanded state only if the browser accessibility inspector is also being used.
5. **Two-session delivery:** if configured, show a message sent from one signed-in browser appearing once in another browser subscribed to the same room, then show that the other room does not receive it. Do not include Firebase tokens or private keys.

No screenshots are included in the repository. Local Firebase/Pusher credentials were configured for manual preview; deployed behavior and production browser evidence have not been verified.

## Limitations and manual setup still required

- **BLOCKED:** the local Firebase Admin key was exposed in chat and must be revoked and rotated before deployment. Production Firebase verification has not been smoke-tested.
- **BLOCKED:** production Pusher channel delivery and required network evidence have not been verified after local setup.
- **BLOCKED:** production deployment still needs a Render Blueprint sync, Atlas replica-set URI/network allowlist, rotated Firebase service-account key, and deployed Firebase authorized domain. No live URL is claimed.
- **NOT MEASURED:** Lighthouse Accessibility 95+, full screen-reader/manual keyboard review, and actual one-WebSocket evidence across 20+ messages.
- The test replica set validates Change Stream mechanics locally, not multi-instance operation or a production Pusher service. Deployment is intentionally single-backend-instance for this homework.
