import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, "src");

function collectFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      collectFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

test("GĐ5 Layer 1 (Zero-XSS): no dangerouslySetInnerHTML or eval in src/", () => {
  const files = collectFiles(SRC_DIR);
  for (const file of files) {
    const content = readFileSync(file, "utf8");
    assert.equal(
      /dangerouslySetInnerHTML\s*=/.test(content),
      false,
      `Forbidden dangerouslySetInnerHTML found in ${file}`
    );
    assert.equal(
      /\beval\s*\(/.test(content),
      false,
      `Forbidden eval() found in ${file}`
    );
  }
});

test("GĐ5 Layer 3 (RLS 2 Roles & Zero-Trust Auth): 6 tables RLS enabled & no getSession()", () => {
  const sql = readFileSync(
    join(ROOT, "supabase", "migrations", "001_cograde_v2_schema.sql"),
    "utf8"
  );

  const tables = [
    "teachers",
    "classes",
    "students",
    "assignments",
    "submissions",
    "payment_transactions",
  ];
  for (const table of tables) {
    assert.equal(
      sql.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`),
      true,
      `Missing RLS on public.${table}`
    );
  }

  // Ensure server auth never relies on getSession()
  const serverAuth = readFileSync(
    join(SRC_DIR, "lib", "supabase", "server.ts"),
    "utf8"
  );
  assert.equal(serverAuth.includes("getUser()"), true);
  assert.equal(serverAuth.includes("auth.getSession("), false);
});

test("GĐ5 Layer 6 & 7 (Atomic RPCs): service_role only grants in SQL migration", () => {
  const sql = readFileSync(
    join(ROOT, "supabase", "migrations", "001_cograde_v2_schema.sql"),
    "utf8"
  );
  assert.equal(
    sql.includes("REVOKE ALL ON FUNCTION public.deduct_teacher_credit_atomic(UUID) FROM PUBLIC, anon, authenticated;"),
    true
  );
  assert.equal(
    sql.includes("REVOKE ALL ON FUNCTION public.create_class_with_quota_check(UUID, TEXT, NUMERIC, TEXT) FROM PUBLIC, anon, authenticated;"),
    true
  );
  assert.equal(
    sql.includes("REVOKE ALL ON FUNCTION public.process_sepay_webhook_atomic(TEXT, TEXT, INTEGER, JSONB) FROM PUBLIC, anon, authenticated;"),
    true
  );
});

test("GĐ5 Layer 10 (server-only isolation): 100% of src/lib/ai/** and critical server modules import server-only", () => {
  const aiFiles = collectFiles(join(SRC_DIR, "lib", "ai"));
  const criticalServerFiles = [
    ...aiFiles,
    join(SRC_DIR, "lib", "supabase", "server.ts"),
    join(SRC_DIR, "lib", "supabase", "admin.ts"),
    join(SRC_DIR, "lib", "security", "sepay-webhook.ts"),
    join(SRC_DIR, "lib", "security", "exam-integrity.ts"),
    join(SRC_DIR, "lib", "security", "magic-bytes.ts"),
    join(SRC_DIR, "app", "api", "grade", "route.ts"),
    join(SRC_DIR, "app", "api", "demo", "grade", "route.ts"),
    join(SRC_DIR, "app", "api", "webhooks", "sepay", "route.ts"),
  ];

  for (const file of criticalServerFiles) {
    const content = readFileSync(file, "utf8");
    assert.equal(
      content.includes('import "server-only"'),
      true,
      `Missing import "server-only" in ${file}`
    );
  }
});

test("GĐ5 Layer 4 (CSRF): browser mutating API routes verify CSRF Origin", () => {
  const mutatingRoutes = [
    join(SRC_DIR, "app", "api", "classes", "route.ts"),
    join(SRC_DIR, "app", "api", "classes", "[id]", "route.ts"),
    join(SRC_DIR, "app", "api", "classes", "[id]", "students", "route.ts"),
    join(
      SRC_DIR,
      "app",
      "api",
      "classes",
      "[id]",
      "students",
      "[studentId]",
      "reset-password",
      "route.ts"
    ),
    join(SRC_DIR, "app", "api", "grade", "route.ts"),
    join(SRC_DIR, "app", "api", "demo", "grade", "route.ts"),
    join(SRC_DIR, "app", "api", "exam", "[slug]", "start", "route.ts"),
    join(SRC_DIR, "app", "api", "exam", "[slug]", "ocr", "route.ts"),
    join(SRC_DIR, "app", "api", "exam", "[slug]", "submit", "route.ts"),
  ];

  for (const routeFile of mutatingRoutes) {
    const content = readFileSync(routeFile, "utf8");
    assert.equal(
      content.includes("verifyCsrfOrigin"),
      true,
      `Missing verifyCsrfOrigin in ${routeFile}`
    );
  }
});

test("GĐ5 Layer 3 & 6 (Anti-Privilege Escalation & Anti-Replay): app_metadata.role & STARTED guard", () => {
  const serverAuth = readFileSync(
    join(SRC_DIR, "lib", "supabase", "server.ts"),
    "utf8"
  );
  assert.equal(serverAuth.includes("app_metadata?.role"), true);
  assert.equal(serverAuth.includes("user_metadata?.role"), false);

  const submitRoute = readFileSync(
    join(SRC_DIR, "app", "api", "exam", "[slug]", "submit", "route.ts"),
    "utf8"
  );
  assert.equal(submitRoute.includes('.eq("status", "STARTED")'), true);
  assert.equal(submitRoute.includes("ALREADY_SUBMITTED"), true);
});
