# Smart Campus Navigator

Progressive web app for navigating a university campus with route guidance, realtime panels, offline support, and an admin dashboard. 


![Smart Campus Platform](screenshot.png)


## What is safe to publish

This repository is sanitized for GitHub:

- No live `.env` file
- No hardcoded database URL or session secret
- No default seeded admin password
- Local caches, logs, build output, and scratch assets are ignored

## Local setup

1. Install dependencies with `npm install`
2. Copy `.env.example` to `.env`
3. Fill in `DATABASE_URL` and `SESSION_SECRET`
4. Optionally set `SEED_ADMIN_USERNAME` and `SEED_ADMIN_PASSWORD` for a one-time admin bootstrap
5. Run `npm run dev`

## Environment variables

- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: long random secret for session signing
- `PORT`: server port, defaults to `5000`
- `REDIS_URL`: optional Redis cache URL
- `PREDICTION_SERVICE_URL`: optional external prediction service
- `SEED_ADMIN_USERNAME`: optional initial admin username
- `SEED_ADMIN_PASSWORD`: optional initial admin password
