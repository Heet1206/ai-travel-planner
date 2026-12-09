import {
  generateTripItinerary,
  GeminiConfigurationError,
  InvalidItineraryError,
} from "@/lib/gemini-trip-generator";
import { auth } from "@/auth";
import { classifyGeminiFailure } from "@/lib/gemini-errors";
import { tripGenerationRequestSchema } from "@/lib/trip-itinerary";

export const maxDuration = 60;

const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_GENERATIONS_PER_WINDOW = 4;

const generationRequests = new Map<string, { count: number; expiresAt: number }>();

async function readJsonBody(request: Request) {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && Number(declaredLength) > MAX_BODY_BYTES) {
    return { kind: "too-large" as const };
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return { kind: "invalid" as const };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      return { kind: "too-large" as const };
    }

    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return {
      kind: "success" as const,
      body: JSON.parse(new TextDecoder().decode(bytes)) as unknown,
    };
  } catch {
    return { kind: "invalid" as const };
  }
}

function isRateLimited(request: Request) {
  const now = Date.now();
  if (generationRequests.size >= 1000) {
    for (const [ip, entry] of generationRequests) {
      if (entry.expiresAt <= now) generationRequests.delete(ip);
    }
    if (generationRequests.size >= 1000) {
      const oldestIp = generationRequests.keys().next().value;
      if (oldestIp) generationRequests.delete(oldestIp);
    }
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientIp =
    forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const current = generationRequests.get(clientIp);

  if (!current || current.expiresAt <= now) {
    generationRequests.set(clientIp, {
      count: 1,
      expiresAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return false;
  }

  if (current.count >= MAX_GENERATIONS_PER_WINDOW) {
    return true;
  }

  current.count += 1;
  return false;
}

function errorResponse(message: string, status: number, code: string) {
  return Response.json(
    {
      success: false,
      error: { code, message },
    },
    { status }
  );
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return errorResponse(
      "Please sign in before generating a trip.",
      401,
      "AUTHENTICATION_REQUIRED"
    );
  }

  const bodyResult = await readJsonBody(request);
  if (bodyResult.kind === "too-large") {
    return errorResponse(
      "The request is too large. Shorten your preferences and try again.",
      413,
      "REQUEST_TOO_LARGE"
    );
  }
  if (bodyResult.kind === "invalid") {
    return errorResponse("Please send valid trip details.", 400, "INVALID_JSON");
  }

  const parsedRequest = tripGenerationRequestSchema.safeParse(bodyResult.body);
  if (!parsedRequest.success) {
    return Response.json(
      {
        success: false,
        error: {
          code: "INVALID_TRIP_DETAILS",
          message: parsedRequest.error.issues[0]?.message
            ?? "Please check your trip details and try again.",
          issues: parsedRequest.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      { status: 400 }
    );
  }

  if (!process.env.GEMINI_API_KEY?.trim()) {
    return errorResponse(
      "Trip generation is not configured yet. Add GEMINI_API_KEY to the server environment and restart the app.",
      503,
      "AI_NOT_CONFIGURED"
    );
  }

  if (isRateLimited(request)) {
    return Response.json(
      {
        success: false,
        error: {
          code: "LOCAL_RATE_LIMIT",
          message: "Too many trip requests. Please wait a few minutes and try again.",
        },
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(RATE_LIMIT_WINDOW_MS / 1000)),
        },
      }
    );
  }

  try {
    const itinerary = await generateTripItinerary(parsedRequest.data);
    return Response.json({ success: true, itinerary });
  } catch (error: unknown) {
    if (error instanceof GeminiConfigurationError) {
      return errorResponse(
        "Trip generation is not configured yet. Add GEMINI_API_KEY to the server environment and restart the app.",
        503,
        "AI_NOT_CONFIGURED"
      );
    }

    if (error instanceof InvalidItineraryError) {
      return errorResponse(
        "Gemini returned an incomplete or invalid itinerary. Please try generating it again.",
        502,
        "INVALID_AI_RESPONSE"
      );
    }

    const failureKind = classifyGeminiFailure(error);
    if (failureKind === "quota") {
      return errorResponse(
        "Gemini is temporarily rate-limited or its free-tier quota is exhausted. Check your Google AI Studio quota and try again later.",
        429,
        "GEMINI_QUOTA_EXCEEDED"
      );
    }

    if (failureKind === "credentials") {
      const status =
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        typeof error.status === "number"
          ? error.status
          : undefined;
      console.error("Gemini rejected the server credentials.", {
        status,
      });
      return errorResponse(
        "Gemini is unavailable. Check that the server API key and Google AI Studio project are configured correctly.",
        503,
        "AI_CONFIGURATION_ERROR"
      );
    }

    const errorName = error instanceof Error ? error.name : "UnknownError";
    const status =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof error.status === "number"
        ? error.status
        : undefined;
    const providerMessage =
      error instanceof Error ? error.message.slice(0, 400) : undefined;
    console.error(
      `Trip itinerary generation failed. name=${errorName} status=${status ?? "unknown"} ${providerMessage ?? ""}`
    );

    if (failureKind === "timeout") {
      return errorResponse(
        "Trip generation took too long. Please try again.",
        504,
        "AI_REQUEST_TIMEOUT"
      );
    }

    return errorResponse(
      "Trip generation is temporarily unavailable. Please try again later.",
      502,
      "AI_PROVIDER_ERROR"
    );
  }
}
