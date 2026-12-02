import { GradingResultSchema } from "@/lib/schemas/grading";

export interface DashboardClassRow {
  id: string;
  name: string;
  class_code: string;
  target_band: number | null;
  is_archived: boolean;
}

export interface DashboardStudentRow {
  id: string;
  class_id: string;
  full_name: string;
  username: string;
  target_band: number | null;
}

export interface DashboardAssignmentRow {
  id: string;
  class_id: string | null;
  title: string;
  task_type: "TASK_1" | "TASK_2";
  prompt_text: string;
  time_limit_minutes: number;
  strict_mode: boolean;
  share_slug: string;
  is_active: boolean;
  max_submissions: number;
  submissions_count: number;
  created_at: string;
}

export interface DashboardSubmissionRow {
  id: string;
  assignment_id: string;
  class_id: string | null;
  student_id: string | null;
  student_name_input: string;
  word_count: number;
  server_duration_seconds: number | null;
  paste_attempts_blocked: number;
  tab_switches_count: number;
  overall_band: number | null;
  teacher_final_json: unknown;
  ai_draft_json: unknown;
  public_report_slug: string;
  status: "STARTED" | "SUBMITTED" | "AI_GRADED" | "TEACHER_APPROVED";
  created_at: string;
}

export interface StudentProgressPoint {
  submissionId: string;
  dateVi: string;
  overallBand: number;
  assignmentTitle: string;
}

export interface StudentProgressSummary {
  studentId: string;
  fullName: string;
  username: string;
  targetBand: number | null;
  submissionsCount: number;
  latestBand: number | null;
  averageBand: number | null;
  trendDelta: number | null;
  timeline: StudentProgressPoint[];
}

export interface ClassAnalyticsSummary {
  classId: string;
  className: string;
  totalStudents: number;
  submittedStudentsCount: number;
  submissionRatePercent: number;
  unsubmittedStudents: Array<{ id: string; fullName: string; username: string }>;
  averageOverall: number | null;
  criteriaAverages: {
    tr: number | null;
    cc: number | null;
    lr: number | null;
    gra: number | null;
  };
  studentProgress: StudentProgressSummary[];
}

function roundToOneDecimal(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Math.round((sum / values.length) * 10) / 10;
}

/**
 * Computes V2 Class & Per-Student Progress Analytics from relational DB rows:
 * - Submission rate & unsubmitted student roster
 * - Class averages across all 4 IELTS criteria (TR, CC, LR, GRA) & Overall
 * - Per-student Band progression timeline & delta trend
 */
export function computeClassAnalytics(
  classes: ReadonlyArray<DashboardClassRow>,
  students: ReadonlyArray<DashboardStudentRow>,
  assignments: ReadonlyArray<DashboardAssignmentRow>,
  submissions: ReadonlyArray<DashboardSubmissionRow>
): ClassAnalyticsSummary[] {
  const assignmentTitleById = new Map(assignments.map((a) => [a.id, a.title]));

  return classes
    .filter((cls) => !cls.is_archived)
    .map((cls) => {
      const classStudents = students.filter((s) => s.class_id === cls.id);
      const classSubmissions = submissions
        .filter((sub) => sub.class_id === cls.id && sub.status !== "STARTED")
        .sort(
          (a, b) =>
            Date.parse(a.created_at || "0") - Date.parse(b.created_at || "0")
        );

      const submittedStudentIds = new Set(
        classSubmissions
          .map((sub) => sub.student_id)
          .filter((id): id is string => Boolean(id))
      );

      const unsubmittedStudents = classStudents
        .filter((s) => !submittedStudentIds.has(s.id))
        .map((s) => ({
          id: s.id,
          fullName: s.full_name,
          username: s.username,
        }));

      const totalStudents = classStudents.length;
      const submittedStudentsCount = totalStudents - unsubmittedStudents.length;
      const submissionRatePercent =
        totalStudents > 0
          ? Math.round((submittedStudentsCount / totalStudents) * 100)
          : 0;

      const trScores: number[] = [];
      const ccScores: number[] = [];
      const lrScores: number[] = [];
      const graScores: number[] = [];
      const overallScores: number[] = [];

      for (const sub of classSubmissions) {
        if (typeof sub.overall_band === "number") {
          overallScores.push(sub.overall_band);
        }
        const parsed = GradingResultSchema.safeParse(
          sub.teacher_final_json ?? sub.ai_draft_json
        );
        if (parsed.success) {
          trScores.push(parsed.data.criteria.tr.band);
          ccScores.push(parsed.data.criteria.cc.band);
          lrScores.push(parsed.data.criteria.lr.band);
          graScores.push(parsed.data.criteria.gra.band);
        }
      }

      const studentProgress: StudentProgressSummary[] = classStudents.map(
        (student) => {
          const ownSubs = classSubmissions.filter(
            (sub) => sub.student_id === student.id
          );

          const timeline: StudentProgressPoint[] = ownSubs
            .filter((sub) => typeof sub.overall_band === "number")
            .map((sub) => ({
              submissionId: sub.id,
              dateVi: new Date(sub.created_at).toLocaleDateString("vi-VN"),
              overallBand: sub.overall_band!,
              assignmentTitle:
                assignmentTitleById.get(sub.assignment_id) || "Bài Writing",
            }));

          const bands = timeline.map((p) => p.overallBand);
          const latestBand = bands.length > 0 ? bands[bands.length - 1]! : null;
          const firstBand = bands.length > 0 ? bands[0]! : null;
          const trendDelta =
            bands.length >= 2 && latestBand !== null && firstBand !== null
              ? Math.round((latestBand - firstBand) * 10) / 10
              : null;

          return {
            studentId: student.id,
            fullName: student.full_name,
            username: student.username,
            targetBand: student.target_band,
            submissionsCount: ownSubs.length,
            latestBand,
            averageBand: roundToOneDecimal(bands),
            trendDelta,
            timeline,
          };
        }
      );

      return {
        classId: cls.id,
        className: cls.name,
        totalStudents,
        submittedStudentsCount,
        submissionRatePercent,
        unsubmittedStudents,
        averageOverall: roundToOneDecimal(overallScores),
        criteriaAverages: {
          tr: roundToOneDecimal(trScores),
          cc: roundToOneDecimal(ccScores),
          lr: roundToOneDecimal(lrScores),
          gra: roundToOneDecimal(graScores),
        },
        studentProgress,
      };
    });
}
