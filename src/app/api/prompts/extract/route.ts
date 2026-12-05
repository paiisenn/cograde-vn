import "server-only";

import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import {
  detectPromptFileByMagicBytes,
  extractTextFromDocxBuffer,
  heuristicParseExtractedPrompt,
} from "@/lib/prompts/file-extractor";

const ExtractedPromptSchema = z.object({
  title: z.string().trim().min(3).max(150),
  taskType: z.enum(["TASK_1", "TASK_2"]),
  topic: z.string().trim().min(2).max(50),
  promptText: z.string().trim().min(15).max(2900),
});

function getGoogleApiKey(): string {
  return (
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    ""
  );
}

/**
 * POST /api/prompts/extract
 * Extracts an IELTS Writing prompt from an uploaded DOCX, TXT, PDF, or Image (PNG/JPG/WebP).
 * - DOCX & TXT: Instant 0ms zero-cost server-side text extraction.
 * - PDF & Image: Gemini 2.5 Flash multimodal OCR extraction.
 * - Optionally saves directly to `teacher_prompts` when `saveToLibrary === "true"`.
 */
export async function POST(request: Request) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Yêu cầu không hợp lệ." } },
      { status: 403 }
    );
  }

  const { user, role } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", messageVi: "Vui lòng đăng nhập." } },
      { status: 401 }
    );
  }
  if (role !== "teacher") {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", messageVi: "Chỉ tài khoản Giáo viên có quyền tải đề." } },
      { status: 403 }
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

  const file = formData.get("file");
  const saveToLibrary = formData.get("saveToLibrary") === "true";

  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", messageVi: "Vui lòng chọn 1 file PDF, DOCX, TXT hoặc ảnh." } },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detected = detectPromptFileByMagicBytes(buffer, file.name);

  if (!detected.ok) {
    return NextResponse.json(
      { ok: false, error: { code: "INVALID_FILE", messageVi: detected.messageVi } },
      { status: 400 }
    );
  }

  let extracted: {
    title: string;
    taskType: "TASK_1" | "TASK_2";
    topic: string;
    promptText: string;
  };

  try {
    if (detected.kind === "docx") {
      const rawText = extractTextFromDocxBuffer(buffer);
      if (rawText.length < 15) {
        return NextResponse.json(
          {
            ok: false,
            error: {
              code: "EMPTY_DOCUMENT",
              messageVi:
                "Không tìm thấy nội dung chữ trong file DOCX này (nếu đề là ảnh dán trong Word, hãy chụp ảnh màn hình hoặc xuất PDF để OCR).",
            },
          },
          { status: 422 }
        );
      }
      extracted = heuristicParseExtractedPrompt(rawText, file.name);
    } else if (detected.kind === "txt") {
      const rawText = buffer.toString("utf8");
      if (rawText.trim().length < 15) {
        return NextResponse.json(
          {
            ok: false,
            error: {
              code: "EMPTY_DOCUMENT",
              messageVi: "File TXT quá ngắn (cần tối thiểu 15 ký tự).",
            },
          },
          { status: 422 }
        );
      }
      extracted = heuristicParseExtractedPrompt(rawText, file.name);
    } else {
      // PDF or Image -> Gemini 2.5 Flash Multimodal OCR
      const googleKey = getGoogleApiKey();
      if (!googleKey) {
        return NextResponse.json(
          {
            ok: false,
            error: {
              code: "AI_NOT_CONFIGURED",
              messageVi:
                "OCR file PDF/Ảnh cần cấu hình GOOGLE_GENERATIVE_AI_API_KEY. Mẹo: bạn có thể tải file .docx hoặc .txt để trích xuất ngay không cần AI key!",
            },
          },
          { status: 503 }
        );
      }

      const google = createGoogleGenerativeAI({ apiKey: googleKey });
      const { object } = await generateObject({
        model: google("gemini-2.5-flash"),
        schema: ExtractedPromptSchema,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Extract the IELTS Writing exam prompt from this document or image. Return clean English promptText (include key chart/map/process data summary if it is Task 1), infer taskType (TASK_1 or TASK_2), short topic (e.g., Education, Environment, Line Graph), and a concise title.",
              },
              detected.kind === "pdf"
                ? {
                    type: "file",
                    data: buffer,
                    mimeType: "application/pdf",
                  }
                : {
                    type: "image",
                    image: buffer,
                    mimeType: detected.mimeType,
                  },
            ],
          },
        ],
      });

      extracted = object;
    }
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "EXTRACT_FAILED",
          messageVi:
            "Không thể đọc nội dung từ file này. Vui lòng thử file rõ nét hơn hoặc định dạng DOCX/PDF chuẩn.",
        },
      },
      { status: 422 }
    );
  }

  let savedPrompt = null;
  if (saveToLibrary) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("teacher_prompts")
        .insert({
          teacher_id: user.id,
          title: extracted.title,
          task_type: extracted.taskType,
          topic: extracted.topic,
          prompt_text: extracted.promptText,
          source_type: detected.kind,
          source_filename: file.name.slice(0, 180),
        })
        .select(
          "id, title, task_type, topic, prompt_text, source_type, source_filename, created_at"
        )
        .maybeSingle();

      if (data) {
        savedPrompt = data;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    data: {
      extracted,
      sourceType: detected.kind,
      sourceFilename: file.name,
      savedPrompt,
    },
  });
}
