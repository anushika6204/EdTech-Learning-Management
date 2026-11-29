# EduSphere data model

## Core ownership

- A course belongs to an owner.
- A course contains ordered topics.
- A topic contains ordered lessons.
- A learner may have one active enrollment record per course.
- Lesson progress is unique by learner and lesson.
- Assessment attempts are unique by learner, assessment, and attempt number.
- A submission belongs to exactly one attempt.
- A certificate is unique by learner and course.

## Concurrency decisions

- Use PostgreSQL transactions for enrollment, attempt creation, submission, and certificate issuance.
- Use unique constraints for duplicate prevention.
- Lock or compare-and-set attempt state before grading.
- Use idempotency keys for background jobs and external payment/webhook events.
- Store immutable assessment versions so submissions are graded against the version originally assigned.

## Diagram

```text
User ──1:N── Enrollment ──N:1── Course
                                ├──1:N── Topic ──1:N── Lesson
                                ├──1:N── Assessment ──1:N── Attempt ──1:1── Submission
                                ├──1:N── Assignment ──1:N── AssignmentSubmission ──1:N── RubricScore
                                └──1:N── Certificate
User ──1:N── LessonProgress
User ──1:N── AuditEvent
```
