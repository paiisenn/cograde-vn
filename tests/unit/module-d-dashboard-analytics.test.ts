import test from "node:test";
import assert from "node:assert/strict";
import {
  computeClassAnalytics,
  type DashboardAssignmentRow,
  type DashboardClassRow,
  type DashboardStudentRow,
  type DashboardSubmissionRow,
} from "../../src/lib/dashboard/analytics";
import { SAMPLE_STUDIO_SUBMISSION } from "../../src/lib/demo/sample-grading";

test("computeClassAnalytics accurately calculates submission rate, unsubmitted list, criteria averages, and student Band progression", () => {
  const classes: DashboardClassRow[] = [
    {
      id: "cls-1",
      name: "IELTS Intensive K14",
      class_code: "K14A01",
      target_band: 7.0,
      is_archived: false,
    },
  ];

  const students: DashboardStudentRow[] = [
    {
      id: "st-1",
      class_id: "cls-1",
      full_name: "Nguyễn Minh Quân",
      username: "hs_minhquan",
      target_band: 7.0,
    },
    {
      id: "st-2",
      class_id: "cls-1",
      full_name: "Trần Bảo Ngọc",
      username: "hs_baongoc",
      target_band: 6.5,
    },
  ];

  const assignments: DashboardAssignmentRow[] = [
    {
      id: "as-1",
      class_id: "cls-1",
      title: "Tuần 1 — Giao thông đô thị",
      task_type: "TASK_2",
      prompt_text: "Discuss both views...",
      time_limit_minutes: 40,
      strict_mode: true,
      share_slug: "slug-week-1",
      is_active: true,
      max_submissions: 60,
      submissions_count: 2,
      created_at: "2026-11-20T08:00:00.000Z",
    },
  ];

  const submissions: DashboardSubmissionRow[] = [
    {
      id: "sub-1",
      assignment_id: "as-1",
      class_id: "cls-1",
      student_id: "st-1",
      student_name_input: "Nguyễn Minh Quân",
      word_count: 265,
      server_duration_seconds: 2100,
      paste_attempts_blocked: 0,
      tab_switches_count: 1,
      overall_band: 6.0,
      teacher_final_json: {
        ...SAMPLE_STUDIO_SUBMISSION.grading,
        overallBand: 6.0,
        criteria: {
          ...SAMPLE_STUDIO_SUBMISSION.grading.criteria,
          tr: { ...SAMPLE_STUDIO_SUBMISSION.grading.criteria.tr, band: 6.0 },
          cc: { ...SAMPLE_STUDIO_SUBMISSION.grading.criteria.cc, band: 6.0 },
          lr: { ...SAMPLE_STUDIO_SUBMISSION.grading.criteria.lr, band: 6.0 },
          gra: { ...SAMPLE_STUDIO_SUBMISSION.grading.criteria.gra, band: 6.0 },
        },
      },
      ai_draft_json: null,
      public_report_slug: "rep-1",
      status: "TEACHER_APPROVED",
      created_at: "2026-11-22T08:00:00.000Z",
    },
    {
      id: "sub-2",
      assignment_id: "as-1",
      class_id: "cls-1",
      student_id: "st-1",
      student_name_input: "Nguyễn Minh Quân",
      word_count: 280,
      server_duration_seconds: 2200,
      paste_attempts_blocked: 0,
      tab_switches_count: 0,
      overall_band: 7.0,
      teacher_final_json: {
        ...SAMPLE_STUDIO_SUBMISSION.grading,
        overallBand: 7.0,
        criteria: {
          ...SAMPLE_STUDIO_SUBMISSION.grading.criteria,
          tr: { ...SAMPLE_STUDIO_SUBMISSION.grading.criteria.tr, band: 7.0 },
          cc: { ...SAMPLE_STUDIO_SUBMISSION.grading.criteria.cc, band: 7.0 },
          lr: { ...SAMPLE_STUDIO_SUBMISSION.grading.criteria.lr, band: 7.0 },
          gra: { ...SAMPLE_STUDIO_SUBMISSION.grading.criteria.gra, band: 7.0 },
        },
      },
      ai_draft_json: null,
      public_report_slug: "rep-2",
      status: "TEACHER_APPROVED",
      created_at: "2026-11-29T08:00:00.000Z",
    },
  ];

  const summaries = computeClassAnalytics(
    classes,
    students,
    assignments,
    submissions
  );

  assert.equal(summaries.length, 1);
  const k14 = summaries[0]!;
  assert.equal(k14.totalStudents, 2);
  assert.equal(k14.submittedStudentsCount, 1);
  assert.equal(k14.submissionRatePercent, 50);
  assert.equal(k14.unsubmittedStudents.length, 1);
  assert.equal(k14.unsubmittedStudents[0]?.username, "hs_baongoc");
  assert.equal(k14.averageOverall, 6.5);
  assert.equal(k14.criteriaAverages.tr, 6.5);

  const quan = k14.studentProgress.find((s) => s.studentId === "st-1")!;
  assert.equal(quan.latestBand, 7.0);
  assert.equal(quan.trendDelta, 1.0);
  assert.equal(quan.timeline.length, 2);
});
