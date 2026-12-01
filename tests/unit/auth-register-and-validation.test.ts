import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeStudentLoginEmail,
  RegisterTeacherSchema,
  sanitizeRedirectPath,
  validateConfirmPassword,
  validateEmailRealtime,
  validatePasswordRealtime,
} from "../../src/lib/auth/validation";
import { verifyCsrfOrigin } from "../../src/lib/security/csrf";

test("validateEmailRealtime catches single-char typo domains like test1@g.com", () => {
  assert.equal(validateEmailRealtime("test1@g.com").valid, false);
  assert.equal(validateEmailRealtime("invalid-email").valid, false);
  assert.equal(validateEmailRealtime("co.mai@gmail.com").valid, true);
  assert.equal(validateEmailRealtime("teacher@ielts.edu.vn").valid, true);
});

test("validatePasswordRealtime and validateConfirmPassword enforce rules", () => {
  assert.equal(validatePasswordRealtime("1234567").valid, false);
  assert.equal(validatePasswordRealtime("StrongPass123").valid, true);
  assert.equal(validateConfirmPassword("StrongPass123", "WrongPass").valid, false);
  assert.equal(validateConfirmPassword("StrongPass123", "StrongPass123").valid, true);
});

test("normalizeStudentLoginEmail converts username to internal student domain", () => {
  assert.equal(
    normalizeStudentLoginEmail("HS_MinhQuan"),
    "hs_minhquan@student.cograde.vn"
  );
  assert.equal(
    normalizeStudentLoginEmail("student@custom.vn"),
    "student@custom.vn"
  );
});

test("sanitizeRedirectPath blocks open redirect attacks", () => {
  assert.equal(sanitizeRedirectPath("https://evil.com", "/dashboard"), "/dashboard");
  assert.equal(sanitizeRedirectPath("//evil.com/phish", "/dashboard"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/api/auth/signout", "/dashboard"), "/dashboard");
  assert.equal(
    sanitizeRedirectPath("/dashboard/classes?page=2", "/dashboard"),
    "/dashboard/classes?page=2"
  );
});

test("RegisterTeacherSchema rejects extra mass-assignment fields", () => {
  const valid = RegisterTeacherSchema.safeParse({
    fullName: "Cô Mai Anh",
    email: "co.mai@gmail.com",
    password: "Password123!",
  });
  assert.equal(valid.success, true);

  const tampered = RegisterTeacherSchema.safeParse({
    fullName: "Cô Mai Anh",
    email: "co.mai@gmail.com",
    password: "Password123!",
    plan_tier: "pro",
  });
  assert.equal(tampered.success, false);
});

test("verifyCsrfOrigin allows same-origin and blocks cross-origin requests", () => {
  const sameOrigin = new Headers({
    host: "localhost:3000",
    origin: "http://localhost:3000",
  });
  assert.equal(verifyCsrfOrigin(sameOrigin).ok, true);

  const crossOrigin = new Headers({
    host: "cograde.vn",
    origin: "https://attacker.example",
  });
  assert.equal(verifyCsrfOrigin(crossOrigin).ok, false);
});
