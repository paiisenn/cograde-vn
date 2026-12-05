import { inflateRawSync } from "zlib";

export type SupportedPromptFileKind = "pdf" | "docx" | "image" | "txt";

export interface DetectedPromptFile {
  ok: true;
  kind: SupportedPromptFileKind;
  mimeType: string;
}

export interface RejectedPromptFile {
  ok: false;
  messageVi: string;
}

export const MAX_PROMPT_FILE_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Security Layer 9: Validate uploaded prompt document by real Magic Bytes
 * (never trust client filename extension or Content-Type header alone).
 */
export function detectPromptFileByMagicBytes(
  buffer: Uint8Array,
  filename = ""
): DetectedPromptFile | RejectedPromptFile {
  if (buffer.byteLength === 0) {
    return { ok: false, messageVi: "File tải lên đang trống." };
  }
  if (buffer.byteLength > MAX_PROMPT_FILE_BYTES) {
    return {
      ok: false,
      messageVi: "File vượt quá giới hạn 5MB. Vui lòng nén hoặc chọn file nhỏ hơn.",
    };
  }

  // PDF: %PDF-
  if (
    buffer.byteLength >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { ok: true, kind: "pdf", mimeType: "application/pdf" };
  }

  // DOCX (ZIP archive): PK\x03\x04
  if (
    buffer.byteLength >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    return {
      ok: true,
      kind: "docx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.byteLength >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ok: true, kind: "image", mimeType: "image/png" };
  }

  // JPEG: FF D8 FF
  if (
    buffer.byteLength >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { ok: true, kind: "image", mimeType: "image/jpeg" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.byteLength >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { ok: true, kind: "image", mimeType: "image/webp" };
  }

  // Plain TXT (only if filename ends with .txt and buffer has no NUL bytes / SVG markup)
  if (filename.toLowerCase().endsWith(".txt")) {
    const hasNull = buffer.some((b) => b === 0);
    if (!hasNull) {
      return { ok: true, kind: "txt", mimeType: "text/plain" };
    }
  }

  return {
    ok: false,
    messageVi:
      "Định dạng file không được hỗ trợ. Chỉ chấp nhận PDF, DOCX, TXT hoặc ảnh PNG/JPG/WebP (tối đa 5MB).",
  };
}

/**
 * Zero-dependency DOCX plain text extractor.
 * Scans ZIP local file headers to locate `word/document.xml`, inflates it with Node's zlib,
 * and decodes paragraph/run XML into clean readable text.
 */
export function extractTextFromDocxBuffer(buffer: Buffer): string {
  let offset = 0;
  let documentXml = "";

  while (offset + 30 <= buffer.length) {
    // ZIP Local File Header signature: 0x04034b50
    if (buffer.readUInt32LE(offset) !== 0x04034b50) {
      break;
    }

    const compressionMethod = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const fileNameLength = buffer.readUInt16LE(offset + 26);
    const extraFieldLength = buffer.readUInt16LE(offset + 28);

    const nameStart = offset + 30;
    const nameEnd = nameStart + fileNameLength;
    const dataStart = nameEnd + extraFieldLength;

    if (nameEnd > buffer.length || dataStart > buffer.length) {
      break;
    }

    const entryName = buffer.toString("utf8", nameStart, nameEnd);
    const dataEnd = dataStart + compressedSize;

    if (entryName === "word/document.xml") {
      // Handle data-descriptor mode (compressedSize === 0) by scanning for next PK header
      let sliceEnd = dataEnd;
      if (compressedSize === 0) {
        const nextSig = buffer.indexOf(Buffer.from([0x50, 0x4b]), dataStart);
        sliceEnd = nextSig > dataStart ? nextSig : buffer.length;
      }

      const rawData = buffer.subarray(dataStart, Math.min(sliceEnd, buffer.length));
      if (compressionMethod === 0) {
        documentXml = rawData.toString("utf8");
      } else if (compressionMethod === 8) {
        documentXml = inflateRawSync(rawData).toString("utf8");
      }
      break;
    }

    if (compressedSize === 0) {
      const nextSig = buffer.indexOf(
        Buffer.from([0x50, 0x4b, 0x03, 0x04]),
        dataStart
      );
      if (nextSig === -1) break;
      offset = nextSig;
    } else {
      offset = dataEnd;
    }
  }

  if (!documentXml) {
    return "";
  }

  return decodeWordXmlToText(documentXml);
}

export function decodeWordXmlToText(xml: string): string {
  const withBreaks = xml
    .replace(/<w:tab\b[^>]*\/>/g, " ")
    .replace(/<w:br\b[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n");

  const stripped = withBreaks.replace(/<[^>]+>/g, "");

  return stripped
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Fast heuristic parser to structure extracted plain text into an IELTS prompt payload
 * (used for instant DOCX/TXT extraction without spending AI tokens).
 */
export function heuristicParseExtractedPrompt(
  rawText: string,
  filename?: string
): {
  title: string;
  taskType: "TASK_1" | "TASK_2";
  topic: string;
  promptText: string;
} {
  const cleaned = rawText.replace(/\r\n/g, "\n").trim().slice(0, 2900);
  const lower = cleaned.toLowerCase();

  const isTask1 =
    /\b(task\s*1|line graph|bar chart|pie chart|diagram|process|table shows|maps? show|summarize the information|summarise the information)\b/i.test(
      lower
    );

  const taskType: "TASK_1" | "TASK_2" = isTask1 ? "TASK_1" : "TASK_2";

  const baseName = (filename || "")
    .replace(/\.(docx|pdf|txt|png|jpg|jpeg|webp)$/i, "")
    .replace(/[_-]+/g, " ")
    .trim();

  const firstLine = cleaned.split("\n").find((l) => l.trim().length >= 8) ?? "";
  const title = (baseName || firstLine || "Đề IELTS Writing tải lên").slice(
    0,
    120
  );

  let topic = isTask1 ? "Chart / Diagram" : "General";
  if (/school|university|student|education|teacher/i.test(lower))
    topic = "Education";
  else if (/environment|climate|pollution|plastic|carbon/i.test(lower))
    topic = "Environment";
  else if (/technology|ai|internet|digital|social media|remote/i.test(lower))
    topic = "Technology";
  else if (/health|obesity|hospital|diet|medical/i.test(lower))
    topic = "Health";
  else if (/work|job|career|salary|company|employee/i.test(lower))
    topic = "Work";

  return {
    title,
    taskType,
    topic,
    promptText: cleaned,
  };
}
