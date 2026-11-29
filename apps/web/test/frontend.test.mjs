import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("required LMS pages are present", () => {
  assert.ok(fs.existsSync("app/catalog/page.tsx"));
  assert.ok(fs.existsSync("app/dashboard/page.tsx"));
  assert.ok(fs.existsSync("app/login/page.tsx"));
});
