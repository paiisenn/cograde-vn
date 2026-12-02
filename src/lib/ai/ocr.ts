import "server-only";

import { generateText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { buildOcrSystemPrompt } from "@/lib/ai/prompts";
import type { AllowedImageMime } from "@/lib/security/magic-bytes";

/**
 * Transcribes a handwritten IELTS essay image (PNG/JPEG/WebP) into plain text
 * using Gemini 2.5 Flash vision (supporting GOOGLE_GENERATIVE_AI_API_KEY & GEMINI_API_KEY)
 * with OpenAI GPT-4o-mini fallback.
 */
export async function transcribeHandwrittenEssay(
  imageBytes: Uint8Array,
  mimeType: AllowedImageMime
): Promise<string> {
  const googleApiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    "";
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());

  const userMessages = [
    {
      role: "user" as const,
      content: [
        {
          type: "text" as const,
          text: "Hãy chép lại chính xác nguyên văn bài viết tay tiếng Anh trong ảnh này.",
        },
        {
          type: "image" as const,
          image: imageBytes,
          mimeType,
        },
      ],
    },
  ];

  if (googleApiKey) {
    try {
      const googleProvider = createGoogleGenerativeAI({ apiKey: googleApiKey });
      const { text } = await generateText({
        model: googleProvider("gemini-2.5-flash"),
        system: buildOcrSystemPrompt(),
        messages: userMessages,
        temperature: 0,
      });
      return text.trim();
    } catch {
      // Fall through to OpenAI fallback
    }
  }

  if (hasOpenAi) {
    const { text } = await generateText({
      model: openai("gpt-4o-mini"),
      system: buildOcrSystemPrompt(),
      messages: userMessages,
      temperature: 0,
    });
    return text.trim();
  }

  throw new Error("AI_PROVIDER_NOT_CONFIGURED");
}
