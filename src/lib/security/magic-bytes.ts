import "server-only";

export {
  MAX_OCR_IMAGE_BYTES,
  validateImageMagicBytes,
  type AllowedImageMime,
  type MagicBytesValidationResult,
} from "@/lib/security/magic-bytes-core";
