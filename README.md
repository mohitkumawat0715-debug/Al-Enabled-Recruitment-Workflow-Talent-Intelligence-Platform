# Job Application Tracker Portal

A full-stack, production-structured portal to track job applications across stages (`APPLIED → OA → INTERVIEW → OFFER`), manage tasks, contacts, versioned resumes/cover letters, scheduled reminders with `.ics` calendar export, funnel analytics, and JD keyword/skill-gap matching.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), Tailwind CSS, `@dnd-kit/core` (Kanban Drag & Drop), Recharts (Weekly Velocity Chart), PWA (Manifest + Offline Service Worker)
- **Backend API:** NestJS, Prisma ORM, PostgreSQL 16, JWT (HTTP-only Cookies), `bcrypt`, `class-validator`
- **Background Jobs:** BullMQ + Redis 7 (Delayed 30-min prior task reminders + `.ics` generation)
- **Object Storage:** MinIO (S3-compatible) + AWS SDK v3 Presigned URLs (1-hour expiry)
- **Optional NLP Microservice:** FastAPI (Python) for JD keyword extraction & resume match scoring
- **Containerization:** Docker + Docker Compose (all 6 services)

---

## Monorepo Structure

```text
job-application-tracker/
├── apps/
│   ├── api/            # NestJS + Prisma + BullMQ + MinIO S3
│   ├── web/            # Next.js + Tailwind + Kanban + Analytics + PWA
│   └── nlp/            # Optional FastAPI JD Keyword & Skill Matcher
├── docker-compose.yml  # postgres, redis, minio, nlp, api, web
├── sample-import.csv   # Sample CSV for bulk import testing
└── .env.example
```

---

## Quick Start (Docker — All 6 Services)

Run the entire stack with a single command:

```bash
docker compose up --build
```

Services available:
- **Web App (Next.js):** http://localhost:3000
- **API (NestJS):** http://localhost:3001
- **NLP Service (FastAPI):** http://localhost:8000/docs
- **MinIO Console:** http://localhost:9001 (`minioadmin` / `minioadmin`)
- **PostgreSQL:** `localhost:5432` | **Redis:** `localhost:6379`

---

## Run Locally (Development)

```bash
# 1. Copy environment file
cp .env.example apps/api/.env

# 2. Start infrastructure (PostgreSQL, Redis, MinIO, NLP)
docker compose up -d postgres redis minio nlp

# 3. Install dependencies & run Prisma migration
pnpm install
pnpm prisma:generate
pnpm prisma:migrate --name init_schema

# 4. (Optional) Seed demo data (demo@jobtracker.dev / secret123)
pnpm --filter api exec ts-node prisma/seed.ts

# 5. Start API & Web in separate terminals
pnpm dev:api
pnpm dev:web
```

---

## Running Tests

```bash
npm run test
# or
pnpm test
```

- **Backend (Jest):** 8 unit tests covering `AuthService`, `ApplicationsService`, and `AnalyticsService`.
- **Frontend (Jest + React Testing Library):** 4 tests covering `KanbanBoard` and `DashboardPage`.

---

## API Endpoints Reference

### Auth
- `POST /auth/register` — Register user (bcrypt + HTTP-only cookies)
- `POST /auth/login` — Login & set Access/Refresh cookies
- `POST /auth/logout` — Clear auth cookies
- `GET /auth/me` — Get logged-in user (Protected)

### Applications, Import/Export, Quick-Add & Analysis
- `GET /applications?stage=&company=&search=` — List & filter applications
- `GET /applications/:id` — Full application details with history, tasks, docs, notes
- `POST /applications` — Create application + initial `StageHistory`
- `PATCH /applications/:id` — Update details
- `PATCH /applications/:id/stage` — Move stage + log `StageHistory` + optional `Note`
- `DELETE /applications/:id` — Delete application
- `POST /applications/import` — Bulk CSV (`file`) or JSON import with row-level error report
- `POST /applications/quick-add` — Auto-fill company/role/location from Job URL or JD text
- `GET /applications/export?format=csv` — Export all applications as CSV
- `POST /applications/:id/analyze` — Call FastAPI NLP & persist skills/missingSkills/matchScore
- `GET /applications/:id/analysis` — Fetch saved analysis

### Tasks & Calendar Reminders
- `POST /applications/:id/tasks` — Create task (+ auto-schedule BullMQ reminder 30 min prior)
- `GET /applications/:id/tasks` — List application tasks
- `PATCH /tasks/:id` — Update / mark done (cancels/reschedules BullMQ job)
- `DELETE /tasks/:id` — Delete task & cancel BullMQ job
- `GET /tasks/:id/reminder.ics` — Download RFC 5545 `.ics` calendar invite

### Documents (MinIO / S3), Contacts, Notes & Analytics
- `POST /applications/:id/documents` — Upload file to MinIO/S3 & save metadata
- `GET /applications/:id/documents` — List documents
- `GET /documents/:id/download` — Return 1-hour presigned S3 download URL
- `DELETE /documents/:id` — Delete from MinIO/S3 & DB
- `POST /contacts` | `GET /contacts` | `GET /applications/:id/contacts` | `DELETE /contacts/:id`
- `POST /applications/:id/notes` | `GET /applications/:id/notes`
- `GET /analytics/summary?range=7d|30d|all` — Funnel, response rate, offer rate, avg time-to-response, weekly velocity, recent activity

---

## Interview Talking Points

1. **Normalized Schema & Funnel Analytics:** Separate `Company` and `StageHistory` tables prevent string typos and let us compute true monotonic funnel conversion and `avgTimeToResponseDays` accurately.
2. **Security by Default:** JWTs are stored in `httpOnly` cookies (mitigating XSS token theft), passwords use `bcrypt`, global `ValidationPipe` strips unknown fields, and every query scopes by `userId`.
3. **Reliable Background Jobs (BullMQ + Redis):** Reminders are persisted in Redis delayed sorted sets (survive restarts, support retries & cancellation) instead of fragile in-memory timers, and export standard `.ics` calendar files.
4. **Decoupled Optional NLP Microservice (FastAPI):** Keeps CPU/text processing out of Node's event loop, allows independent scaling, and degrades gracefully if disabled.
5. **Production Hardening:** S3-compatible MinIO storage with 1-hour presigned URLs (no private bucket exposure), partial-success CSV import, PWA offline caching, automated unit/UI tests, and single-command Docker Compose deployment.
