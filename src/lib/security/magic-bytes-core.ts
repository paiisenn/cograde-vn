export const MAX_OCR_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export type AllowedImageMime = "image/png" | "image/jpeg" | "image/webp";

export interface MagicBytesValidationResult {
  ok: boolean;
  mimeType?: AllowedImageMime;
  code?: "FILE_TOO_LARGE" | "EMPTY_FILE" | "SVG_FORBIDDEN" | "INVALID_MAGIC_BYTES";
  messageVi?: string;
}

/**
 * Security Layer 8 (Magic Bytes Image Validation):
 * Inspects actual binary file signatures (not client-controlled extensions or MIME headers).
 * Allows ONLY PNG, JPEG, WebP <= 5MB and explicitly forbids SVG / XML / HTML payloads.
 */
export function validateImageMagicBytes(
  bytes: Uint8Array,
  filename?: string
): MagicBytesValidationResult {
  if (!bytes || bytes.length === 0) {
    return {
      ok: false,
      code: "EMPTY_FILE",
      messageVi: "Tệp ảnh trống, vui lòng chọn ảnh chụp bài viết hợp lệ.",
    };
  }

  if (bytes.length > MAX_OCR_IMAGE_BYTES) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      messageVi: "Ảnh vượt quá giới hạn 5MB. Vui lòng nén hoặc chụp lại ảnh nhỏ hơn.",
    };
  }

  if (filename && /\.svgz?$/i.test(filename.trim())) {
    return {
      ok: false,
      code: "SVG_FORBIDDEN",
      messageVi: "Định dạng SVG bị cấm vì lý do bảo mật. Vui lòng tải lên PNG, JPEG hoặc WebP.",
    };
  }

  const headText = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes.subarray(0, Math.min(bytes.length, 256)))
    .trimStart()
    .toLowerCase();
  if (
    headText.startsWith("<svg") ||
    headText.startsWith("<?xml") ||
    headText.startsWith("<!doctype") ||
    headText.startsWith("<html")
  ) {
    return {
      ok: false,
      code: "SVG_FORBIDDEN",
      messageVi: "Phát hiện nội dung SVG/XML không hợp lệ. Chỉ chấp nhận ảnh chụp PNG, JPEG hoặc WebP.",
    };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ok: true, mimeType: "image/png" };
  }

  // JPEG: FF D8 FF
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { ok: true, mimeType: "image/jpeg" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ok: true, mimeType: "image/webp" };
  }

  return {
    ok: false,
    code: "INVALID_MAGIC_BYTES",
    messageVi: "Định dạng ảnh không hợp lệ. Chỉ chấp nhận ảnh PNG, JPEG hoặc WebP thật.",
  };
}
