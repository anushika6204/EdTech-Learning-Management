import express from "express";
import cors from "cors";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import { z } from "zod";
import {
  users,
  courses,
  enrollments,
  lessonProgress,
  attempts,
  submissions,
  certificates,
  auditEvents,
  assignments,
  assignmentSubmissions,
  rubricScores,
  notifications,
  refreshTokens
} from "./data.js";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:3000" }));
app.use(express.json({ limit: "1mb" }));

app.use((req, res, next) => {
  req.requestId = req.headers["x-request-id"] || crypto.randomUUID();
  res.setHeader("x-request-id", req.requestId);
  next();
});

function error(res, status, code, message, requestId) {
  return res.status(status).json({ error: { code, message, requestId } });
}

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return error(res, 401, "AUTH_REQUIRED", "Authentication required", req.requestId);
  try {
    req.user = jwt.verify(header.slice(7), process.env.JWT_SECRET || "development-secret");
    next();
  } catch {
    error(res, 401, "INVALID_TOKEN", "Invalid or expired token", req.requestId);
  }
}

function authorize(...roles) {
  return (req, res, next) => roles.includes(req.user.role) ? next() : error(res, 403, "FORBIDDEN", "Insufficient role", req.requestId);
}

function key(userId, itemId) {
  return `${userId}:${itemId}`;
}

app.get("/api/v1/health", (req, res) => res.json({ status: "ok", requestId: req.requestId }));
app.get("/api/v1/ready", (req, res) => res.json({
  status: "ready",
  dependencies: {
    postgres: process.env.DATABASE_URL ? "configured" : "not-configured-demonstration-store",
    redis: process.env.REDIS_URL ? "configured" : "not-configured"
  }
}));

app.get("/api/v1/metrics", auth, authorize("administrator"), (req, res) => res.json({
  data: {
    users: users.length,
    courses: courses.length,
    enrollments: enrollments.size,
    inProgressAttempts: [...attempts.values()].flat().filter(a => a.status === "in_progress").length,
    certificates: certificates.size,
    auditEvents: auditEvents.length
  }
}));

app.post("/api/v1/auth/login", (req, res) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(8) }).safeParse(req.body);
  if (!parsed.success) return error(res, 400, "VALIDATION_ERROR", "Invalid login data", req.requestId);
  const user = users.find(u => u.email === parsed.data.email && u.password === parsed.data.password);
  if (!user) return error(res, 401, "INVALID_CREDENTIALS", "Invalid email or password", req.requestId);
  const token = jwt.sign({ sub: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET || "development-secret", { expiresIn: "15m" });
  const refreshToken = crypto.randomUUID();
  refreshTokens.set(refreshToken, { userId: user.id, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.json({ data: { token, refreshToken, user: { id: user.id, name: user.name, role: user.role, email: user.email } } });
});

app.post("/api/v1/auth/refresh", (req, res) => {
  const parsed = z.object({ refreshToken: z.string().uuid() }).safeParse(req.body);
  if (!parsed.success) return error(res, 400, "VALIDATION_ERROR", "Invalid refresh token", req.requestId);
  const stored = refreshTokens.get(parsed.data.refreshToken);
  if (!stored || stored.expiresAt <= Date.now()) {
    refreshTokens.delete(parsed.data.refreshToken);
    return error(res, 401, "INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired", req.requestId);
  }
  const user = users.find(u => u.id === stored.userId);
  if (!user) {
    refreshTokens.delete(parsed.data.refreshToken);
    return error(res, 401, "INVALID_REFRESH_TOKEN", "Refresh token is invalid", req.requestId);
  }
  refreshTokens.delete(parsed.data.refreshToken);
  const token = jwt.sign({ sub: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET || "development-secret", { expiresIn: "15m" });
  const nextRefreshToken = crypto.randomUUID();
  refreshTokens.set(nextRefreshToken, { userId: user.id, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.json({ data: { token, refreshToken: nextRefreshToken } });
});

app.post("/api/v1/auth/logout", (req, res) => {
  const parsed = z.object({ refreshToken: z.string().uuid() }).safeParse(req.body);
  if (parsed.success) refreshTokens.delete(parsed.data.refreshToken);
  res.status(204).send();
});

app.get("/api/v1/courses", auth, (req, res) => {
  res.json({ data: courses.map(({ topics, assessments, ...course }) => course), meta: { page: 1, pageSize: 20, total: courses.length } });
});

app.get("/api/v1/courses/:courseId", auth, (req, res) => {
  const course = courses.find(c => c.id === req.params.courseId);
  if (!course) return error(res, 404, "COURSE_NOT_FOUND", "Course not found", req.requestId);
  res.json({ data: course });
});

app.patch("/api/v1/courses/:courseId", auth, authorize("instructor", "course_author", "administrator"), (req, res) => {
  const course = courses.find(c => c.id === req.params.courseId);
  if (!course) return error(res, 404, "COURSE_NOT_FOUND", "Course not found", req.requestId);
  if (req.user.role !== "administrator" && course.ownerId !== req.user.sub) {
    return error(res, 403, "NOT_COURSE_OWNER", "Only the course owner or administrator can update this course", req.requestId);
  }
  const parsed = z.object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().min(10).max(1000).optional(),
    published: z.boolean().optional()
  }).safeParse(req.body);
  if (!parsed.success) return error(res, 400, "VALIDATION_ERROR", "Invalid course update", req.requestId);
  Object.assign(course, parsed.data);
  auditEvents.push({
    action: "course.updated",
    actorId: req.user.sub,
    courseId: course.id,
    requestId: req.requestId,
    changes: parsed.data
  });
  res.json({ data: course });
});

app.post("/api/v1/courses/:courseId/enrollments", auth, authorize("learner"), (req, res) => {
  const course = courses.find(c => c.id === req.params.courseId);
  if (!course) return error(res, 404, "COURSE_NOT_FOUND", "Course not found", req.requestId);
  const k = key(req.user.sub, course.id);
  if (enrollments.has(k)) return error(res, 409, "ALREADY_ENROLLED", "Learner is already enrolled", req.requestId);
  const enrollment = { id: crypto.randomUUID(), learnerId: req.user.sub, courseId: course.id, status: "active", createdAt: new Date().toISOString() };
  enrollments.set(k, enrollment);
  auditEvents.push({ action: "enrollment.created", actorId: req.user.sub, courseId: course.id, requestId: req.requestId });
  res.status(201).json({ data: enrollment });
});

app.post("/api/v1/lessons/:lessonId/progress", auth, authorize("learner"), (req, res) => {
  const parsed = z.object({ courseId: z.string(), completed: z.boolean() }).safeParse(req.body);
  if (!parsed.success) return error(res, 400, "VALIDATION_ERROR", "Invalid progress data", req.requestId);
  const course = courses.find(c => c.id === parsed.data.courseId);
  const lesson = course?.topics.flatMap(t => t.lessons).find(l => l.id === req.params.lessonId);
  if (!lesson) return error(res, 404, "LESSON_NOT_FOUND", "Lesson not found", req.requestId);
  const enrollment = enrollments.get(key(req.user.sub, parsed.data.courseId));
  if (!enrollment) return error(res, 403, "NOT_ENROLLED", "Learner is not enrolled", req.requestId);
  if (lesson.locked) return error(res, 403, "LESSON_LOCKED", "Complete prerequisites before opening this lesson", req.requestId);
  const k = key(req.user.sub, lesson.id);
  const prior = lessonProgress.get(k);
  if (prior?.completed && parsed.data.completed) return res.status(200).json({ data: prior });
  const progress = { learnerId: req.user.sub, lessonId: lesson.id, courseId: course.id, completed: parsed.data.completed, updatedAt: new Date().toISOString() };
  lessonProgress.set(k, progress);
  res.json({ data: progress });
});

app.post("/api/v1/assessments/:assessmentId/attempts", auth, authorize("learner"), (req, res) => {
  const assessment = courses.flatMap(c => c.assessments).find(a => a.id === req.params.assessmentId);
  if (!assessment) return error(res, 404, "ASSESSMENT_NOT_FOUND", "Assessment not found", req.requestId);
  const course = courses.find(c => c.assessments.some(a => a.id === assessment.id));
  if (!enrollments.has(key(req.user.sub, course.id))) return error(res, 403, "NOT_ENROLLED", "Learner is not enrolled", req.requestId);
  const k = key(req.user.sub, assessment.id);
  const existing = attempts.get(k) || [];
  if (existing.length >= assessment.maxAttempts) return error(res, 409, "ATTEMPT_LIMIT_REACHED", "Maximum attempts reached", req.requestId);
  const attempt = { id: crypto.randomUUID(), learnerId: req.user.sub, assessmentId: assessment.id, number: existing.length + 1, status: "in_progress", answers: [], createdAt: new Date().toISOString() };
  existing.push(attempt);
  attempts.set(k, existing);
  res.status(201).json({ data: attempt });
});

app.post("/api/v1/attempts/:attemptId/submit", auth, authorize("learner"), (req, res) => {
  const parsed = z.object({ answers: z.record(z.string(), z.string()).refine(v => Object.keys(v).length > 0) }).safeParse(req.body);
  if (!parsed.success) return error(res, 400, "VALIDATION_ERROR", "At least one answer is required", req.requestId);
  const allAttempts = [...attempts.values()].flat();
  const attempt = allAttempts.find(a => a.id === req.params.attemptId);
  if (!attempt || attempt.learnerId !== req.user.sub) return error(res, 404, "ATTEMPT_NOT_FOUND", "Attempt not found", req.requestId);
  if (attempt.status === "submitted") return res.status(200).json({ data: attempt.submission });
  const assessment = courses.flatMap(c => c.assessments).find(a => a.id === attempt.assessmentId);
  let correct = 0;
  for (const question of assessment.questions) if (parsed.data.answers[question.id] === question.answer) correct++;
  const score = Math.round((correct / assessment.questions.length) * 100);
  attempt.status = "submitted";
  attempt.submission = { attemptId: attempt.id, score, passed: score >= 70, submittedAt: new Date().toISOString() };
  submissions.set(attempt.id, attempt.submission);
  res.json({ data: attempt.submission });
});

app.get("/api/v1/courses/:courseId/assignments", auth, (req, res) => {
  const course = courses.find(c => c.id === req.params.courseId);
  if (!course) return error(res, 404, "COURSE_NOT_FOUND", "Course not found", req.requestId);
  const data = [...assignments.values()].filter(a => a.courseId === course.id);
  res.json({ data, meta: { page: 1, pageSize: 20, total: data.length } });
});

app.post("/api/v1/assignments/:assignmentId/submissions", auth, authorize("learner"), (req, res) => {
  const assignment = assignments.get(req.params.assignmentId);
  if (!assignment) return error(res, 404, "ASSIGNMENT_NOT_FOUND", "Assignment not found", req.requestId);
  if (!enrollments.has(key(req.user.sub, assignment.courseId))) {
    return error(res, 403, "NOT_ENROLLED", "Learner is not enrolled", req.requestId);
  }
  const parsed = z.object({
    content: z.string().trim().max(20_000).optional(),
    fileUrl: z.string().url().optional()
  }).refine(v => v.content || v.fileUrl, "Content or fileUrl is required").safeParse(req.body);
  if (!parsed.success) return error(res, 400, "VALIDATION_ERROR", "Assignment content or fileUrl is required", req.requestId);
  const k = key(req.user.sub, assignment.id);
  if (assignmentSubmissions.has(k)) return res.status(200).json({ data: assignmentSubmissions.get(k) });
  const submission = {
    id: crypto.randomUUID(),
    assignmentId: assignment.id,
    learnerId: req.user.sub,
    content: parsed.data.content || null,
    fileUrl: parsed.data.fileUrl || null,
    status: "submitted",
    submittedAt: new Date().toISOString()
  };
  assignmentSubmissions.set(k, submission);
  notifications.set(`notification:${crypto.randomUUID()}`, {
    userId: req.user.sub,
    type: "assignment_submitted",
    message: `Assignment submitted: ${assignment.title}`,
    read: false,
    createdAt: submission.submittedAt
  });
  res.status(201).json({ data: submission });
});

app.post("/api/v1/assignment-submissions/:submissionId/grade", auth, authorize("assessor", "instructor", "administrator"), (req, res) => {
  const submission = [...assignmentSubmissions.values()].find(s => s.id === req.params.submissionId);
  if (!submission) return error(res, 404, "SUBMISSION_NOT_FOUND", "Assignment submission not found", req.requestId);
  const assignment = assignments.get(submission.assignmentId);
  const course = assignment ? courses.find(c => c.id === assignment.courseId) : null;
  if (req.user.role === "instructor" && (!course || course.ownerId !== req.user.sub)) {
    return error(res, 403, "NOT_COURSE_OWNER", "Only the course instructor or administrator can grade this submission", req.requestId);
  }
  if (submission.status === "graded") return res.status(200).json({ data: submission });
  const parsed = z.object({
    score: z.number().min(0).max(100),
    feedback: z.string().trim().min(1).max(5000)
  }).safeParse(req.body);
  if (!parsed.success) return error(res, 400, "VALIDATION_ERROR", "Score must be from 0 to 100", req.requestId);
  submission.status = "graded";
  submission.score = parsed.data.score;
  submission.feedback = parsed.data.feedback;
  submission.gradedBy = req.user.sub;
  submission.gradedAt = new Date().toISOString();
  rubricScores.set(submission.id, [{ criterion: "overall", score: parsed.data.score, maxScore: 100, feedback: parsed.data.feedback }]);
  notifications.set(`notification:${crypto.randomUUID()}`, {
    userId: submission.learnerId,
    type: "assignment_graded",
    message: `Assignment grade: ${parsed.data.score}/100`,
    read: false,
    createdAt: submission.gradedAt
  });
  res.json({ data: submission });
});

app.get("/api/v1/me/notifications", auth, (req, res) => {
  const data = [...notifications.values()].filter(n => n.userId === req.user.sub);
  res.json({ data, meta: { page: 1, pageSize: 20, total: data.length } });
});

app.post("/api/v1/courses/:courseId/certificate", auth, authorize("learner"), (req, res) => {
  const enrollment = enrollments.get(key(req.user.sub, req.params.courseId));
  if (!enrollment) return error(res, 403, "NOT_ENROLLED", "Learner is not enrolled", req.requestId);
  const course = courses.find(c => c.id === req.params.courseId);
  if (!course) return error(res, 404, "COURSE_NOT_FOUND", "Course not found", req.requestId);
  const courseAttempts = [...attempts.values()].flat().filter(a => a.learnerId === req.user.sub && course.assessments.some(x => x.id === a.assessmentId));
  const passed = courseAttempts.some(a => a.submission?.passed);
  if (!passed) return error(res, 409, "CERTIFICATE_NOT_ELIGIBLE", "Pass an assessment before requesting a certificate", req.requestId);
  const k = key(req.user.sub, course.id);
  if (!certificates.has(k)) certificates.set(k, { id: `CERT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, learnerId: req.user.sub, courseId: course.id, issuedAt: new Date().toISOString() });
  res.status(201).json({ data: certificates.get(k) });
});

app.get("/api/v1/me/certificates", auth, authorize("learner"), (req, res) => {
  const data = [...certificates.entries()].filter(([k]) => k.startsWith(`${req.user.sub}:`)).map(([, value]) => value);
  res.json({ data });
});

app.use((req, res) => error(res, 404, "NOT_FOUND", "Route not found", req.requestId));
app.use((err, req, res, next) => {
  console.error(JSON.stringify({ level: "error", requestId: req.requestId, message: err.message }));
  error(res, 500, "INTERNAL_ERROR", "An unexpected error occurred", req.requestId);
});

export { app };
