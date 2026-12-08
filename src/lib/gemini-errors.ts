import { ApiError } from "@google/genai";

export type GeminiFailureKind = "quota" | "credentials" | "timeout" | "provider";

export function classifyGeminiFailure(error: unknown): GeminiFailureKind {
  if (error instanceof ApiError) {
    if (error.status === 429) return "quota";
    if (error.status === 401 || error.status === 403) return "credentials";
  }

  if (
    error instanceof Error &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  ) {
    return "timeout";
  }

  return "provider";
}
