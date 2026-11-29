# Architecture

```text
Browser
  |
  v
Next.js UI --> Express LMS API --> PostgreSQL
                  |
                  +--> Redis jobs/cache
                  |
                  +--> FastAPI analytics/grading utility
                  |
                  +--> External providers (mock/sandbox)
```

## Ownership

- Express owns courses, enrollments, progress, attempts, submissions, grades, and certificates.
- FastAPI owns derived analytics and deterministic processing; it does not become a second system of record.
- PostgreSQL owns authoritative persistent state.
- Redis is reserved for caching, notification work, and retry-safe background jobs.

## Data integrity

Attempt limits, enrollment checks, grading transitions, and certificate eligibility are enforced in the API. PostgreSQL unique constraints prevent duplicate enrollment and duplicate submission records. Production writes should use transactions and row locking/optimistic state transitions.

## Security

JWT claims carry identity and role; resource checks remain server-side. Helmet and CORS restrict browser exposure, JSON input is bounded, Zod validates payloads, and errors omit stack traces. Secrets belong in environment variables.
