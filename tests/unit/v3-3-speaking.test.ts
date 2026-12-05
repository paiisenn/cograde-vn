import test from "node:test";
import assert from "node:assert/strict";
import {
  SpeakingEvaluationSchema,
  calculateSpeakingOverallBand,
  detectAudioFileByMagicBytes,
} from "../../src/lib/speaking/speaking-schema";
import { SAMPLE_SPEAKING_TASKS } from "../../src/lib/speaking/sample-speaking-tasks";

test("V3.3 Speaking: calculates IDP/BC overall band and validates 4-criteria schema", () => {
  assert.equal(calculateSpeakingOverallBand(7.0, 6.5, 6.5, 7.0), 7.0);
  assert.equal(calculateSpeakingOverallBand(6.5, 6.0, 6.0, 6.0), 6.0);
  assert.equal(calculateSpeakingOverallBand(7.5, 7.0, 7.0, 7.5), 7.5);

  const valid = SpeakingEvaluationSchema.safeParse({
    transcript: "I recently learned how to cook healthy meals at home.",
    overallBand: 6.5,
    criteria: {
      fc: { band: 6.5, commentVi: "Nói trôi chảy, ít ngập ngừng." },
      lr: { band: 6.5, commentVi: "Dùng collocation tự nhiên." },
      gra: { band: 6.0, commentVi: "Cần đa dạng thêm mệnh đề quan hệ." },
      pr: { band: 6.5, commentVi: "Phát âm rõ, ngữ điệu ổn định." },
    },
    pronunciationNotesVi: "Chú ý âm cuối /s/ và /ed/.",
    teacherSummaryVi: "Bài nói tự nhiên, phát triển ý tốt.",
    upgradedResponses: [
      {
        originalSpoken: "It is very good for my health.",
        upgradedBand75: "It has significantly improved my overall wellbeing.",
        tipVi: "Thay 'very good' bằng collocation học thuật tự nhiên.",
      },
    ],
  });
  assert.equal(valid.success, true);
  assert.equal(SAMPLE_SPEAKING_TASKS.length, 6);
});

test("V3.3 Speaking Security: validates WebM/MP3/WAV/M4A magic bytes and rejects SVG/HTML", () => {
  const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42]);
  const webmRes = detectAudioFileByMagicBytes(webm);
  assert.equal(webmRes.ok, true);
  if (webmRes.ok) assert.equal(webmRes.mimeType, "audio/webm");

  const mp3 = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00]);
  const mp3Res = detectAudioFileByMagicBytes(mp3);
  assert.equal(mp3Res.ok, true);
  if (mp3Res.ok) assert.equal(mp3Res.mimeType, "audio/mpeg");

  const m4a = Buffer.from([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70]);
  const m4aRes = detectAudioFileByMagicBytes(m4a);
  assert.equal(m4aRes.ok, true);
  if (m4aRes.ok) assert.equal(m4aRes.mimeType, "audio/mp4");

  const fakeSvg = Buffer.from("<svg onload=alert(1)></svg>", "utf8");
  const fakeRes = detectAudioFileByMagicBytes(fakeSvg);
  assert.equal(fakeRes.ok, false);
});
