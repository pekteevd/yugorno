# Yugorno 0.6.1: Deployka production runbook

## Deployment target

Use the existing Deployka project **yugorno-test**. Do not create a second project and do not deploy from main.

GitHub repository: https://github.com/pekteevd/yugorno
Release branch: feature/production-ready-release
Container build: repository-root Dockerfile
Start command: npm start
Health check: GET /health

The application is designed as a **single-instance** Node.js service. Do not run multiple replicas: the current JSON write queues, short-lived desktop-pairing requests, and Telegram long polling are process-local.

## Required Deployka environment

| Variable | Value |
|---|---|
| NODE_ENV | production |
| BOT_TOKEN | Existing token for the exact bot connected to this Deployka project. Keep it in Deployka ENV only. |
| BOT_USERNAME | Exact username of that bot, without @. |
| WEBAPP_URL | Public HTTPS URL assigned to this Deployka project. |
| YUGORNO_OWNER_TELEGRAM_ID | Numeric Telegram user ID of the owner's phone account. |
| SESSION_SECRET | Unique random secret, at least 32 characters. |
| YUGORNO_DATA_DIR | /data |
| YUGORNO_UPLOAD_DIR | /data/uploads |
| YUGORNO_PRIVATE_UPLOAD_DIR | /data/private-uploads |
| DISABLE_BOT_POLLING | false, unless another known service intentionally handles this bot's getUpdates. |
| YUGORNO_MODERATOR_IDS | Optional comma-separated Telegram IDs for additional map moderators. |

Never put BOT_TOKEN or SESSION_SECRET in GitHub, source files, screenshots, or chat messages.

## Persistent data

The application writes its JSON store, role registry, public uploads, and private moderation uploads below /data. Confirm that the Deployka project has persistent /data storage before publishing user content. A source redeploy must not replace the data volume.

The current data layer is a single-process JSON store. It is suitable for the initial launch and a small community, not horizontal scaling. Back up /data before any migration or destructive maintenance.

## Telegram polling

Only one live process may call getUpdates for a given bot token. Before starting this release, confirm that no other running project or local process uses the same token for polling. If this app is the bot's active server, keep DISABLE_BOT_POLLING=false.

## Release verification

1. Deploy this branch to the existing yugorno-test project.
2. Confirm the container starts and https://<project-domain>/health returns ok=true, service=yugorno, version=0.6.1.
3. Open the bot's /start message and launch the Mini App.
4. Sign in with the owner's phone Telegram account.
5. In My Profile, verify the account's Telegram ID and the owner controls.
6. On the laptop, open the same HTTPS URL, go to My Profile, request a one-time code, then approve it from the phone.
7. Sign in with the second Telegram account once; the owner can then promote it from the owner panel.
8. Create a test trip, community, place, and route. Restart the service and verify the records and uploaded images remain.
9. Check Deployka logs for repeated restarts, Telegram polling conflicts, or write errors.

## Hosting tier

Free Nano has 128 MB RAM and temporary/idle limits. For a service intended to stay online, use a persistent paid tier with at least 256 MB RAM. Check the exact current checkout terms before changing the plan.