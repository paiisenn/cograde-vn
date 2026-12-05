import { z } from "zod";
import { calculateIeltsOverallBand } from "@/lib/schemas/grading";

export const SpeakingPartSchema = z.enum(["PART_1", "PART_2", "PART_3"]);
export type SpeakingPart = z.infer<typeof SpeakingPartSchema>;

const HalfBandSchema = z
  .number()
  .min(0)
  .max(9)
  .refine((v) => Math.round(v * 2) === v * 2, {
    message: "Điểm Band phải theo bước 0.5 (0.0 – 9.0).",
  });

export const SpeakingCriterionSchema = z
  .object({
    band: HalfBandSchema,
    commentVi: z.string().trim().min(2).max(500),
  })
  .strict();

export const SpeakingUpgradeItemSchema = z
  .object({
    originalSpoken: z.string().trim().min(2).max(400),
    upgradedBand75: z.string().trim().min(2).max(500),
    tipVi: z.string().trim().min(2).max(300),
  })
  .strict();

export const SpeakingEvaluationSchema = z
  .object({
    transcript: z.string().trim().min(1).max(6000),
    overallBand: HalfBandSchema,
    criteria: z
      .object({
        fc: SpeakingCriterionSchema, // Fluency & Coherence
        lr: SpeakingCriterionSchema, // Lexical Resource
        gra: SpeakingCriterionSchema, // Grammatical Range & Accuracy
        pr: SpeakingCriterionSchema, // Pronunciation
      })
      .strict(),
    pronunciationNotesVi: z.string().trim().max(500),
    teacherSummaryVi: z.string().trim().max(500),
    upgradedResponses: z.array(SpeakingUpgradeItemSchema).max(5).default([]),
  })
  .strict();

export type SpeakingEvaluation = z.infer<typeof SpeakingEvaluationSchema>;

export const CreateSpeakingTaskSchema = z
  .object({
    classId: z.string().uuid().nullable().optional(),
    part: SpeakingPartSchema.default("PART_2"),
    title: z
      .string()
      .trim()
      .min(2, "Tiêu đề đề Speaking tối thiểu 2 ký tự.")
      .max(160),
    promptText: z
      .string()
      .trim()
      .min(10, "Nội dung câu hỏi tối thiểu 10 ký tự.")
      .max(2000),
    cueCardBullets: z.array(z.string().trim().min(1).max(200)).max(6).default([]),
    prepSeconds: z.number().int().min(0).max(180).default(60),
    maxRecordSeconds: z.number().int().min(30).max(300).default(120),
  })
  .strict();

export const ApproveSpeakingSubmissionSchema = z
  .object({
    evaluation: SpeakingEvaluationSchema,
  })
  .strict();

export function calculateSpeakingOverallBand(
  fc: number,
  lr: number,
  gra: number,
  pr: number
): number {
  return calculateIeltsOverallBand(fc, lr, gra, pr);
}

export const MAX_SPEAKING_AUDIO_BYTES = 10 * 1024 * 1024; // 10MB (~3 mins)

export type DetectedAudioResult =
  | { ok: true; mimeType: string; ext: string }
  | { ok: false; messageVi: string };

/**
 * Security Layer 9: Validate uploaded/recorded speaking audio by real Magic Bytes
 * (WebM, MP4/M4A, MP3/ID3, WAV, OGG). Blocks HTML/SVG/executables.
 */
export function detectAudioFileByMagicBytes(
  buffer: Uint8Array
): DetectedAudioResult {
  if (buffer.byteLength === 0) {
    return { ok: false, messageVi: "File ghi âm đang trống." };
  }
  if (buffer.byteLength > MAX_SPEAKING_AUDIO_BYTES) {
    return {
      ok: false,
      messageVi: "File ghi âm vượt quá 10MB. Vui lòng thu ngắn lại (tối đa ~3 phút).",
    };
  }

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    buffer.byteLength >= 4 &&
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { ok: true, mimeType: "audio/webm", ext: "webm" };
  }

  // WAV: RIFF....WAVE
  if (
    buffer.byteLength >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x41 &&
    buffer[10] === 0x56 &&
    buffer[11] === 0x45
  ) {
    return { ok: true, mimeType: "audio/wav", ext: "wav" };
  }

  // OGG: OggS
  if (
    buffer.byteLength >= 4 &&
    buffer[0] === 0x4f &&
    buffer[1] === 0x67 &&
    buffer[2] === 0x67 &&
    buffer[3] === 0x53
  ) {
    return { ok: true, mimeType: "audio/ogg", ext: "ogg" };
  }

  // MP3 with ID3 tag ("ID3") or MPEG frame sync (FF FB / FF F3 / FF F2)
  if (
    (buffer.byteLength >= 3 &&
      buffer[0] === 0x49 &&
      buffer[1] === 0x44 &&
      buffer[2] === 0x33) ||
    (buffer.byteLength >= 2 &&
      buffer[0] === 0xff &&
      (buffer[1] === 0xfb || buffer[1] === 0xf3 || buffer[1] === 0xf2))
  ) {
    return { ok: true, mimeType: "audio/mpeg", ext: "mp3" };
  }

  // MP4 / M4A: bytes 4..7 == "ftyp"
  if (
    buffer.byteLength >= 8 &&
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    return { ok: true, mimeType: "audio/mp4", ext: "m4a" };
  }

  return {
    ok: false,
    messageVi:
      "Định dạng âm thanh không hợp lệ. Chỉ chấp nhận bản thu WebM, MP3, M4A/MP4, WAV hoặc OGG (≤ 10MB).",
  };
}
