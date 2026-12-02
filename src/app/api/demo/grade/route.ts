import "server-only";

import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import {
  DemoGradeRequestSchema,
  countWords,
  filterExactQuoteAnnotations,
} from "@/lib/ai/safety-and-math";
import { isAiConfigured, runGradingPipeline } from "@/lib/ai/pipeline";
import { SAMPLE_STUDIO_SUBMISSION } from "@/lib/demo/sample-grading";

const DEMO_LIMIT_PER_IP = 2;
const DEMO_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * POST /api/demo/grade
 * Public interactive demo endpoint for landing page `/` (AC-A7 & Perf Layer):
 * - Origin verification (CSRF Layer 4)
 * - Rate Limit: 2 requests / IP / 24h
 * - Zod .strict() payload validation (essayText 50-4000, promptText 10-1500)
 * - Instant (<5ms) HTTP 200 fallback when AI keys are unconfigured (ghi-chu/14)
 */
export async function POST(request: Request) {
  const csrf = verifyCsrfOrigin(request.headers);
  if (!csrf.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "FORBIDDEN",
          messageVi: "Yêu cầu demo phải xuất phát từ trang CoGrade.vn.",
        },
      },
      { status: 403 }
    );
  }

  const clientIp = extractClientIp(request.headers);
  const rate = checkRateLimit({
    key: `demo_grade:${clientIp}`,
    limit: DEMO_LIMIT_PER_IP,
    windowMs: DEMO_WINDOW_MS,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          messageVi:
            "Bạn đã dùng hết 2 lượt chấm thử miễn phí hôm nay. Đăng ký tài khoản Giáo viên để nhận ngay 15 lượt chấm AI miễn phí!",
        },
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(
            Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))
          ),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "VALIDATION_ERROR", messageVi: "JSON không hợp lệ." },
      },
      { status: 400 }
    );
  }

  const parsed = DemoGradeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          messageVi:
            parsed.error.issues[0]?.message ||
            "Bài viết chấm thử cần từ 50 đến 4000 ký tự.",
        },
      },
      { status: 400 }
    );
  }

  // Instant <5ms demo fallback when AI provider keys are not configured (ghi-chu/14)
  if (!isAiConfigured()) {
    const fallbackAnnotations = filterExactQuoteAnnotations(
      parsed.data.essayText,
      SAMPLE_STUDIO_SUBMISSION.grading.inlineAnnotations
    );

    return NextResponse.json({
      ok: true,
      data: {
        grading: {
          ...SAMPLE_STUDIO_SUBMISSION.grading,
          taskType: parsed.data.taskType,
          wordCount: countWords(parsed.data.essayText),
          inlineAnnotations: fallbackAnnotations,
        },
        demoRemaining: rate.remaining,
        demoMode: "instant-fallback",
      },
    });
  }

  try {
    const grading = await runGradingPipeline(parsed.data);
    return NextResponse.json({
      ok: true,
      data: {
        grading,
        demoRemaining: rate.remaining,
        demoMode: "live-ai",
      },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "AI_GRADING_FAILED",
          messageVi: "Không thể chấm thử lúc này, vui lòng thử lại sau.",
        },
      },
      { status: 503 }
    );
  }
}
