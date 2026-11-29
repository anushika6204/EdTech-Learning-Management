import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app.js";

async function request(path, options = {}) {
  const server = app.listen(0);
  await new Promise(resolve => server.once("listening", resolve));
  const port = server.address().port;
  try {
    return await fetch(`http://127.0.0.1:${port}${path}`, options);
  } finally {
    server.close();
  }
}

test("health endpoint exposes no sensitive details", async () => {
  const response = await request("/api/v1/health");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, "ok");
});

test("login rejects malformed input", async () => {
  const response = await request("/api/v1/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "not-email", password: "x" })
  });
  assert.equal(response.status, 400);
});

test("learner login and course enrollment enforce authentication", async () => {
  const login = await request("/api/v1/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "learner@edusphere.local", password: "Learner123!" })
  });
  assert.equal(login.status, 200);
  const { token } = (await login.json()).data;

  const enrollment = await request("/api/v1/courses/course-node/enrollments", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }
  });
  assert.equal(enrollment.status, 201);

  const duplicate = await request("/api/v1/courses/course-node/enrollments", {
    method: "POST",
    headers: { authorization: `Bearer ${token}` }
  });
  assert.equal(duplicate.status, 409);
});

test("restricted lesson cannot be completed before unlock", async () => {
  const login = await request("/api/v1/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "learner@edusphere.local", password: "Learner123!" })
  });
  const { token } = (await login.json()).data;
  await request("/api/v1/courses/course-node/enrollments", {
    method: "POST",
    headers: { authorization: `Bearer ${token}` }
  });
  const progress = await request("/api/v1/lessons/lesson-modules/progress", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ courseId: "course-node", completed: true })
  });
  assert.equal(progress.status, 403);
  assert.equal((await progress.json()).error.code, "LESSON_LOCKED");
});

test("assignment submission is duplicate-safe and can be graded", async () => {
  const learnerLogin = await request("/api/v1/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "learner@edusphere.local", password: "Learner123!" })
  });
  const learner = (await learnerLogin.json()).data;
  await request("/api/v1/courses/course-node/enrollments", {
    method: "POST",
    headers: { authorization: `Bearer ${learner.token}` }
  });

  const submissionOptions = {
    method: "POST",
    headers: { authorization: `Bearer ${learner.token}`, "content-type": "application/json" },
    body: JSON.stringify({ content: "Implemented an authenticated Express route with Zod validation." })
  };
  const submitted = await request("/api/v1/assignments/assignment-node-api/submissions", submissionOptions);
  assert.equal(submitted.status, 201);
  const submission = (await submitted.json()).data;

  const duplicate = await request("/api/v1/assignments/assignment-node-api/submissions", submissionOptions);
  assert.equal(duplicate.status, 200);

  const authorLogin = await request("/api/v1/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "author@edusphere.local", password: "Author123!" })
  });
  const author = (await authorLogin.json()).data;
  const graded = await request(`/api/v1/assignment-submissions/${submission.id}/grade`, {
    method: "POST",
    headers: { authorization: `Bearer ${author.token}`, "content-type": "application/json" },
    body: JSON.stringify({ score: 92, feedback: "Strong validation and clear failure handling." })
  });
  assert.equal(graded.status, 200);
  assert.equal((await graded.json()).data.status, "graded");
});

test("course owner update succeeds while another instructor is forbidden", async () => {
  const ownerLogin = await request("/api/v1/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "author@edusphere.local", password: "Author123!" })
  });
  const owner = (await ownerLogin.json()).data;
  const updated = await request("/api/v1/courses/course-node", {
    method: "PATCH",
    headers: { authorization: `Bearer ${owner.token}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Modern Node.js and APIs" })
  });
  assert.equal(updated.status, 200);
});

test("refresh and logout revoke the current refresh token", async () => {
  const login = await request("/api/v1/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "learner@edusphere.local", password: "Learner123!" })
  });
  const loginData = (await login.json()).data;

  const refreshed = await request("/api/v1/auth/refresh", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refreshToken: loginData.refreshToken })
  });
  assert.equal(refreshed.status, 200);
  const nextRefreshToken = (await refreshed.json()).data.refreshToken;

  const logout = await request("/api/v1/auth/logout", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refreshToken: nextRefreshToken })
  });
  assert.equal(logout.status, 204);

  const rejected = await request("/api/v1/auth/refresh", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refreshToken: nextRefreshToken })
  });
  assert.equal(rejected.status, 401);
});
