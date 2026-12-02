import test from "node:test";
import assert from "node:assert/strict";
import {
  CreateClassSchema,
  BulkCreateStudentsSchema,
  formatZaloAccountCards,
  generateStudentUsername,
  generateTemporaryPassword,
  parseExcelStudentPaste,
  removeVietnameseDiacritics,
} from "../../src/lib/classes/student-provisioning";

test("GĐ1: removeVietnameseDiacritics handles Vietnamese names cleanly", () => {
  assert.equal(removeVietnameseDiacritics("Nguyễn Đặng Minh Quân"), "Nguyen Dang Minh Quan");
  assert.equal(removeVietnameseDiacritics("Trần Thị Ánh Tuyết"), "Tran Thi Anh Tuyet");
});

test("GĐ1: generateStudentUsername produces collision-free lowercase usernames", () => {
  const existing = new Set<string>();
  const u1 = generateStudentUsername("Nguyễn Minh Quân", "A1B2C3", existing);
  const u2 = generateStudentUsername("Nguyễn Minh Quân", "A1B2C3", existing);

  assert.equal(u1, "hs_nguyenminhquan_a1b2");
  assert.equal(u2, "hs_nguyenminhquan_a1b22");
  assert.match(u1, /^[a-z0-9_]{3,64}$/);
});

test("GĐ1: generateTemporaryPassword excludes ambiguous characters", () => {
  const pw = generateTemporaryPassword(8);
  assert.equal(pw.length, 8);
  assert.equal(/[0O1lI]/.test(pw), false);
});

test("GĐ1: parseExcelStudentPaste supports Excel tabs, pipes, headers, and validates band", () => {
  const raw = [
    "Họ tên\tSĐT phụ huynh\tBand mục tiêu",
    "Nguyễn Minh Quân\t0912345678\t6.5",
    "Trần Gia Hân | 0987654321 | 7.0",
    "Lê Hoàng Nam, 0909111222, 6.3",
  ].join("\n");

  const parsed = parseExcelStudentPaste(raw);
  assert.equal(parsed.students.length, 2);
  assert.equal(parsed.students[0]?.fullName, "Nguyễn Minh Quân");
  assert.equal(parsed.students[0]?.parentPhone, "0912345678");
  assert.equal(parsed.students[0]?.targetBand, 6.5);
  assert.equal(parsed.students[1]?.fullName, "Trần Gia Hân");
  assert.equal(parsed.errors.length, 1);
});

test("GĐ1: formatZaloAccountCards formats ready-to-paste Zalo message", () => {
  const msg = formatZaloAccountCards("IELTS 6.5", "https://cograde.vn/login?tab=student", [
    {
      fullName: "Nguyễn Minh Quân",
      username: "hs_nguyenminhquan_a1b2",
      temporaryPassword: "Abc456Xy",
    },
  ]);

  assert.match(msg, /IELTS 6\.5/);
  assert.match(msg, /hs_nguyenminhquan_a1b2/);
  assert.match(msg, /Abc456Xy/);
});

test("GĐ1: Zod strict schemas reject unknown properties and invalid bands", () => {
  assert.equal(
    CreateClassSchema.safeParse({ name: "IELTS 7.0", targetBand: 7.0 }).success,
    true
  );
  assert.equal(
    CreateClassSchema.safeParse({ name: "IELTS 7.0", extraField: 123 }).success,
    false
  );
  assert.equal(
    BulkCreateStudentsSchema.safeParse({
      students: [{ fullName: "Học sinh A", targetBand: 6.5 }],
    }).success,
    true
  );
});
