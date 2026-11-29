# EduSphere

EduSphere is a learning-management monorepo for courses, lessons, enrollments, assessments, grading, certificates, analytics, and operational evidence.

## Repository layout

- `apps/web` - Next.js learner, catalog, dashboard, and sign-in UI
- `apps/api` - Express REST API and LMS workflow enforcement
- `services/analytics` - FastAPI progress and at-risk analytics
- `database/migrations` - PostgreSQL schema migrations
- `docs` - architecture, API, operations, and RCA notes

## Prerequisites

- Node.js 22+
- Python 3.13+
- Docker Desktop (recommended)
- PostgreSQL 16 and Redis 7 are provided by Compose

## Local setup

1. Copy `.env.example` to `.env`.
2. Install dependencies:

   ```powershell
   npm install
   python -m pip install -r services/analytics/requirements.txt
   ```

3. Start all containers:

   ```powershell
   docker compose up --build
   ```

For split-process development:

```powershell
npm run dev:api
npm run dev:web
cd services/analytics
python -m uvicorn main:app --reload --port 8000
```

Open `http://localhost:3000`. API health is at `http://localhost:4000/api/v1/health`; analytics health is at `http://localhost:8000/health`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Learner | learner@edusphere.local | Learner123! |
| Instructor | author@edusphere.local | Author123! |
| Administrator | admin@edusphere.local | Admin123! |

These are development-only synthetic accounts.

## Tests

```powershell
npm run test:api
npm run test:web
cd services/analytics
pytest -q
```

## API conventions

REST routes use `/api/v1`, JSON, request IDs, pagination metadata for collections, and:

```json
{"error":{"code":"VALIDATION_ERROR","message":"Safe message","requestId":"..."}}
```

The analytics service exposes OpenAPI automatically at `/docs`.

## Current integration status

The API demonstrates server-enforced enrollment, RBAC, prerequisite and attempt rules, deterministic grading, duplicate-submit protection, and certificate eligibility. Its in-memory repository is suitable for local demonstration; PostgreSQL migration ownership is defined for a production implementation. Replace demo credentials and add a real password store before deployment.

Assignment submission and grading, refresh/logout, notifications, course owner updates, metrics, and readiness endpoints are implemented in the local API. Live PostgreSQL persistence, third-party providers, and hosted TLS are deployment tasks rather than simulated completed integrations.

## Evidence index

- Architecture and service ownership: `docs/architecture.md`
- PostgreSQL schema: `database/migrations/001_initial.sql`
- API collection: `docs/edusphere-postman.json`
- Incident reproduction and RCA: `docs/incident-rca.md`
- Assessment implementation status: `docs/assessment-status.md`
- Automated tests: `apps/api/test`, `apps/web/test`, `services/analytics/test_main.py`
- CI evidence: `.github/workflows/ci.yml`
