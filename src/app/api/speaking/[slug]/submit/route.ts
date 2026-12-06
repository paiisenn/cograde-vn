import "server-only";

import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  SpeakingEvaluationSchema,
  calculateSpeakingOverallBand,
  detectAudioFileByMagicBytes,
  type SpeakingEvaluation,
} from "@/lib/speaking/speaking-schema";

function getGoogleApiKey(): string {
  return (
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    ""
  );
}

/**
 * POST /api/speaking/[slug]/submit
 * Receives student's spoken audio (<=10MB, Magic Bytes verified),
 * transcribes + evaluates 4 IELTS Speaking criteria via Gemini 2.5 Flash Audio Multimodal,
 * and saves the draft into `speaking_submissions` for Teacher 30s review.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Yêu cầu không hợp lệ." } },
      { status: 403 }
    );
  }

  const { slug } = await context.params;
  if (!slug || slug.length > 64) {
    return NextResponse.json(
      { ok: false, error: { code: "INVALID_SLUG", messageVi: "Đường dẫn không hợp lệ." } },
      { status: 400 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", messageVi: "Dữ liệu tải lên không hợp lệ." } },
      { status: 400 }
    );
  }

  const audioFile = formData.get("audio");
  const rawDuration = Number(formData.get("durationSeconds") ?? 60);
  const durationSeconds = Number.isFinite(rawDuration)
    ? Math.max(1, Math.min(600, Math.round(rawDuration)))
    : 60;
  const studentNameInput = String(formData.get("studentName") ?? "").trim();

  if (!(audioFile instanceof File)) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", messageVi: "Vui lòng thu âm hoặc chọn file âm thanh." } },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await audioFile.arrayBuffer());
  const detected = detectAudioFileByMagicBytes(buffer);
  if (!detected.ok) {
    return NextResponse.json(
      { ok: false, error: { code: "INVALID_AUDIO", messageVi: detected.messageVi } },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: { code: "DB_NOT_CONFIGURED", messageVi: "Chưa kết nối cơ sở dữ liệu." } },
      { status: 503 }
    );
  }

  const { data: task } = await admin
    .from("speaking_tasks")
    .select("id, teacher_id, class_id, part, title, prompt_text, is_active")
    .eq("share_slug", slug)
    .maybeSingle();

  if (!task || !task.is_active) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", messageVi: "Đề Speaking không tồn tại hoặc đã đóng." } },
      { status: 404 }
    );
  }

  let studentId: string | null = null;
  let studentName = studentNameInput || "Học sinh";

  const { user, role } = await getAuthenticatedUser();
  if (user && role === "student") {
    const { data: stRow } = await admin
      .from("students")
      .select("id, full_name")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    if (stRow) {
      studentId = String(stRow.id);
      studentName = String(stRow.full_name || studentName);
    }
  } else if (!studentId && task.class_id && studentNameInput) {
    // Fallback: match student by full_name inside the same class when submitting via direct link
    const { data: matchedStudent } = await admin
      .from("students")
      .select("id, full_name")
      .eq("class_id", task.class_id)
      .ilike("full_name", studentNameInput)
      .maybeSingle();
    if (matchedStudent) {
      studentId = String(matchedStudent.id);
      studentName = String(matchedStudent.full_name);
    }
  }

  let aiDraft: SpeakingEvaluation | null = null;
  let transcriptText = "";
  let overallBand: number | null = null;
  let status: "SUBMITTED" | "AI_GRADED" = "SUBMITTED";

  const googleKey = getGoogleApiKey();
  if (googleKey) {
    try {
      const google = createGoogleGenerativeAI({ apiKey: googleKey });
      const { object } = await generateObject({
        model: google("gemini-2.5-flash"),
        schema: SpeakingEvaluationSchema,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `You are a certified IELTS Speaking Examiner. Listen carefully to the student's spoken response for ${task.part}: "${task.prompt_text}".
1. Transcribe the student's speech verbatim in English (include noticeable hesitations/fillers if frequent).
2. Score strictly on the 4 official IELTS Speaking criteria (0.0–9.0 in 0.5 steps):
   - fc (Fluency & Coherence)
   - lr (Lexical Resource)
   - gra (Grammatical Range & Accuracy)
   - pr (Pronunciation)
3. Write concise, constructive comments in Vietnamese (commentVi, pronunciationNotesVi, teacherSummaryVi).
4. Provide 2–3 upgradedResponses converting the student's actual spoken sentences into natural Band 7.5+ spoken English.`,
              },
              {
                type: "file",
                data: buffer,
                mimeType: detected.mimeType,
              },
            ],
          },
        ],
      });

      const computedOverall = calculateSpeakingOverallBand(
        object.criteria.fc.band,
        object.criteria.lr.band,
        object.criteria.gra.band,
        object.criteria.pr.band
      );

      aiDraft = {
        ...object,
        overallBand: computedOverall,
      };
      transcriptText = object.transcript;
      overallBand = computedOverall;
      status = "AI_GRADED";
    } catch {
      // Fallback safely to SUBMITTED so student never loses their submission
      status = "SUBMITTED";
    }
  }

  const { data: insertedSub, error: insertErr } = await admin
    .from("speaking_submissions")
    .insert({
      task_id: task.id,
      class_id: task.class_id,
      teacher_id: task.teacher_id,
      student_id: studentId,
      student_name_input: studentName,
      transcript_text: transcriptText,
      duration_seconds: durationSeconds,
      ai_draft_json: aiDraft,
      overall_band: overallBand,
      status,
    })
    .select("id")
    .single();

  if (insertErr || !insertedSub) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "DB_ERROR",
          messageVi: "Không thể lưu bài nói lúc này. Vui lòng thử lại.",
        },
      },
      { status: 500 }
    );
  }

  // Persist raw audio in private Supabase Storage bucket so Teacher can play it back
  try {
    await admin.storage.createBucket("speaking-audio", {
      public: false,
      fileSizeLimit: 10 * 1024 * 1024,
    });
  } catch {
    // Ignore if bucket already exists
  }

  try {
    await admin.storage
      .from("speaking-audio")
      .upload(`${task.teacher_id}/${insertedSub.id}`, buffer, {
        contentType: detected.mimeType,
        upsert: true,
      });
  } catch {
    // Non-fatal: submission & transcript are already persisted in Postgres
  }

  return NextResponse.json({
    ok: true,
    data: {
      status,
      messageVi:
        status === "AI_GRADED"
          ? "AI đã chép lời & chấm nháp xong 4 tiêu chí. Bài nói đã được gửi đến Giáo viên duyệt."
          : "Bản thu âm đã được ghi nhận và gửi đến Giáo viên.",
    },
  });
}
