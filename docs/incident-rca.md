# Incident simulation and response

## Scenario

Duplicated API submissions can cause conflicting grades or repeated certificate evaluation.

## Detection

Compare attempt IDs in structured logs, submission rows, and progress events. A duplicate request carries the same attempt ID and can be reproduced with a repeated POST.

## Root cause

Without an idempotency guard or unique submission key, multiple workers can grade and persist the same attempt.

## Fix

The API returns the existing submission after an attempt reaches `submitted`. PostgreSQL defines `submissions.attempt_id` as unique, and production jobs require an idempotency key.

## Regression test

Submit the same attempt twice and require the second response to reuse the original score and submission state.

## Prevention

Use database transactions, unique attempt/submission constraints, request IDs, duplicate-event tests, alerts on repeated submission IDs, and periodic reconciliation.
