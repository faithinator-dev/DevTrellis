# DevTrellis

**Learn by building. Grow by understanding.**

DevTrellis is an AI-assisted developer learning and debugging platform built for Kiroween 2026. It connects learning paths, coding challenges, static code diagnostics and growth analytics into one continuous feedback loop.

---

## Repository layout

```
devtrellis/
├── server/          Node.js / Express backend (REST API + EJS web interface)
├── mobile/          Flutter companion app (Android / iOS)
├── database/        PostgreSQL migration SQL files
├── docs/            Architecture decisions, API reference, deployment guide
└── .kiro/           Kiro specs and steering files (required for submission)
```

---

## Prerequisites

| Tool | Required version |
|------|-----------------|
| Node.js | 24.x |
| npm | 11.x |
| Flutter | 3.x (stable or beta matching environment) |
| Dart | 3.x |
| Git | 2.x |

A [Supabase](https://supabase.com) project is required for the database and authentication. The free tier is sufficient.

---

## Local development setup

### 1 — Clone the repository

```bash
git clone <repo-url>
cd devtrellis
```

### 2 — Configure the server environment

```bash
cp server/.env.example server/.env
```

Edit `server/.env` and fill in every value. See the comments in `.env.example` for guidance.

### 3 — Run database migrations

Apply the SQL files in `database/migrations/` to your Supabase project in order. See [`docs/database-setup.md`](docs/database-setup.md) for step-by-step instructions.

### 4 — Start the backend server

```bash
cd server
npm install
npm run dev
```

The server starts on `http://localhost:3000` by default. Confirm it is running:

```bash
curl http://localhost:3000/health
# → { "status": "ok", "timestamp": "..." }
```

### 5 — Run server tests

```bash
cd server
npm test
```

### 6 — Start the Flutter app

```bash
cd mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000 --dart-define=SUPABASE_URL=https://YOUR-PROJECT.supabase.co --dart-define=SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Target a connected device or emulator. The app connects to the server URL configured in `mobile/lib/core/api/api_client.dart`.

---

## Environment variables

All required variables are documented in [`server/.env.example`](server/.env.example).

**Never commit a `.env` file containing real credentials.** The `.gitignore` excludes `.env` and all variants except `.env.example`.

---

## Useful commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start server with nodemon (auto-reload) |
| `npm start` | Start server without nodemon |
| `npm test` | Run all server tests |
| `flutter pub get` | Install Flutter dependencies |
| `flutter run` | Run Flutter app on connected device |
| `flutter test` | Run Flutter widget tests |
| `flutter analyze` | Run Dart static analysis |

---

## Documentation

| Document | Location |
|----------|----------|
| Product Requirements | [`docs/PRD.md`](docs/PRD.md) |
| Architecture Design | [`.kiro/specs/devtrellis/architecture.md`](.kiro/specs/devtrellis/architecture.md) |
| Database Schema | [`.kiro/specs/devtrellis/database-schema.md`](.kiro/specs/devtrellis/database-schema.md) |
| API Contracts | [`.kiro/specs/devtrellis/api-contracts.md`](.kiro/specs/devtrellis/api-contracts.md) |
| Database Setup | [`docs/database-setup.md`](docs/database-setup.md) |
| Deployment | [`docs/deployment.md`](docs/deployment.md) |
| Demo Script | [`docs/demo-script.md`](docs/demo-script.md) |
| Submission Checklist | [`docs/submission-checklist.md`](docs/submission-checklist.md) |
| Devpost Draft | [`docs/devpost-submission-draft.md`](docs/devpost-submission-draft.md) |
| Flutter Setup | [`mobile/README.md`](mobile/README.md) |
| UI Overview | [`docs/ui-overview.md`](docs/ui-overview.md) |
| Deployment Guide | [`docs/deployment.md`](docs/deployment.md) |

---

## Security notes

- The Supabase service-role key (`SUPABASE_SERVICE_ROLE_KEY`) is used server-side only. It must never be sent to any client.
- Submitted source code is never executed on the server. Static text analysis only.
- All user-owned resources are protected by server-side ownership checks and Supabase Row Level Security.

---

## Hackathon

**Event:** Kiroween 2026  
**Category:** Frankenstein  
**Requirement:** Public repository with `.kiro/` directory included.

---

## License

MIT — see [`LICENSE`](LICENSE).
