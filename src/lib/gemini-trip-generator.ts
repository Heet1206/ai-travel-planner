
import "server-only";

import { GoogleGenAI } from "@google/genai";
import {
  calculateBudgetTotal,
  getTripDurationDays,
  tripItinerarySchema,
  type TripGenerationRequest,
  type TripItinerary,
} from "./trip-itinerary";

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const MAX_OUTPUT_TOKENS = 16000;
const MAX_ATTEMPTS = 2;

const unsupportedGeminiConstraints = new Set([
  "maxItems",
  "maxLength",
  "maximum",
  "minItems",
  "minLength",
  "minimum",
]);

function simplifyGeminiSchema(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(simplifyGeminiSchema);
  }

  if (typeof value !== "object" || value === null) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !unsupportedGeminiConstraints.has(key))
      .map(([key, child]) => [
        key,
        simplifyGeminiSchema(child),
      ])
  );
}

const geminiResponseSchema = simplifyGeminiSchema(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (await import("zod")).z.toJSONSchema(tripItinerarySchema)
) as Record<string, unknown>;

delete geminiResponseSchema.$schema;

export class GeminiConfigurationError extends Error {
  constructor() {
    super("Gemini API is not configured.");
    this.name = "GeminiConfigurationError";
  }
}

export class InvalidItineraryError extends Error {
  constructor(message = "Gemini generated an invalid itinerary.") {
    super(message);
    this.name = "InvalidItineraryError";
  }
}

function getExpectedDates(
  startDate: string,
  duration: number
): string[] {
  const start = new Date(`${startDate}T00:00:00.000Z`);

  return Array.from({ length: duration }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Corrects dates and day numbers using the user's actual trip dates.
 * Gemini should not be responsible for calculating calendar dates.
 */
function normalizeItinerary(
  generated: TripItinerary,
  request: TripGenerationRequest
): TripItinerary {
  const duration = getTripDurationDays(
    request.startDate,
    request.endDate
  );

  const expectedDates = getExpectedDates(
    request.startDate,
    duration
  );

  if (generated.days.length !== duration) {
    throw new InvalidItineraryError(
      `Expected ${duration} days, received ${generated.days.length}.`
    );
  }

  const normalizedDays = generated.days.map((day, index) => ({
    ...day,
    dayNumber: index + 1,
    date: expectedDates[index],
  }));

  const calculatedTotal = calculateBudgetTotal(
    generated.budgetBreakdown
  );

  let budgetAssessment:
    TripItinerary["tripOverview"]["budgetAssessment"];

  let budgetExplanation: string;

  if (calculatedTotal > request.budget) {
    budgetAssessment = "over_budget";

    budgetExplanation =
      `The estimate is ${formatInr(
        calculatedTotal - request.budget
      )} over your stated budget of ${formatInr(
        request.budget
      )}. Consider reducing accommodation or activities. ` +
      "All costs are estimates.";
  } else if (calculatedTotal >= request.budget * 0.85) {
    budgetAssessment = "tight_budget";

    budgetExplanation =
      "The estimate is within your budget but leaves little " +
      "contingency. All costs are estimates and should be " +
      "verified before booking.";
  } else {
    budgetAssessment = "within_budget";

    budgetExplanation =
      "The estimate is within your total budget. Keep a " +
      "contingency for price changes; all costs are estimates.";
  }

  return {
    ...generated,

    tripOverview: {
      ...generated.tripOverview,
      destination: request.destination,
      startDate: request.startDate,
      endDate: request.endDate,
      duration,
      travelers: request.travelers,
      travelStyle: request.travelStyle,
      totalEstimatedBudget: calculatedTotal,
      requestedBudget: request.budget,
      currency: "INR",
      budgetAssessment,
      budgetExplanation,
    },

    budgetBreakdown: {
      ...generated.budgetBreakdown,
      total: calculatedTotal,
    },

    days: normalizedDays,
  };
}

/**
 * Creates an explicit date list for Gemini.
 */
function buildPrompt(
  request: TripGenerationRequest,
  duration: number,
  correction?: string
): string {
  const expectedDates = getExpectedDates(
    request.startDate,
    duration
  );

  return [
    "You are TripWise, an expert travel itinerary generator.",
    "",
    "Generate a complete and practical travel itinerary.",
    "Return ONLY one valid JSON object.",
    "Do not use Markdown or code fences.",
    "",
    "IMPORTANT TRIP DETAILS:",
    `Destination: ${request.destination}`,
    `Start date: ${request.startDate}`,
    `End date: ${request.endDate}`,
    `Duration: EXACTLY ${duration} days`,
    `Number of travelers: ${request.travelers}`,
    `Total group budget: ${formatInr(request.budget)}`,
    `Travel style: ${request.travelStyle}`,
    "",
    "EXACT DAILY DATES:",
    ...expectedDates.map(
      (date, index) => `Day ${index + 1}: ${date}`
    ),
    "",
    "STRICT REQUIREMENTS:",
    "1. Generate exactly the number of days requested.",
    "2. Copy the exact dates and day numbers above.",
    "3. Each day must have morning, afternoon and evening activities.",
    "4. Provide exactly one activity in each time period.",
    "5. Every activity must have all required fields.",
    "6. Each activity must include at least one attraction.",
    "7. Include at least one restaurant suggestion per day.",
    "8. Include at least one travel tip per day.",
    "9. All costs must be integer amounts in INR.",
    "10. All costs must be realistic for the entire group.",
    "11. Budget categories must add up to the total budget breakdown.",
    "12. Do not return null or omit any required fields.",
    "13. Use realistic travel times and avoid overlapping activities.",
    "14. Keep descriptions concise and useful.",
    "",
    "BUDGET CATEGORIES:",
    "- accommodation",
    "- food",
    "- transportation",
    "- activities",
    "- shopping",
    "- other",
    "",
    "USER PREFERENCES:",
    `Dietary preferences: ${request.dietaryPreferences || "None"}`,
    `Interests: ${request.interests || "None"}`,
    `Special requests: ${request.specialRequests || "None"}`,
    "",
    "IMPORTANT:",
    "Do not invent live prices, opening hours, exact addresses,",
    "bookings or current availability.",
    "Restaurant and attraction suggestions must be verified by the user.",
    "If the budget is unrealistic, explain this honestly.",
    "",
    correction
      ? `PREVIOUS ATTEMPT FAILED. FIX THESE PROBLEMS:\n${correction}`
      : "",
    "",
    "Return the JSON matching the supplied schema exactly.",
  ].join("\n");
}

/**
 * Extracts JSON even if Gemini accidentally adds Markdown fences
 * or introductory text.
 */
function parseGeminiJson(output: string): unknown {
  let cleaned = output.trim();

  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as unknown;
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");

    if (firstBrace === -1 || lastBrace <= firstBrace) {
      throw new InvalidItineraryError(
        "Gemini did not return a valid JSON object."
      );
    }

    try {
      return JSON.parse(
        cleaned.slice(firstBrace, lastBrace + 1)
      ) as unknown;
    } catch {
      throw new InvalidItineraryError(
        "Gemini returned malformed JSON."
      );
    }
  }
}

function getValidationMessage(error: unknown): string {
  if (error instanceof InvalidItineraryError) {
    return error.message;
  }

  return "The previous response did not match the required itinerary structure.";
}

async function generateOnce(
  ai: GoogleGenAI,
  request: TripGenerationRequest,
  duration: number,
  correction?: string
): Promise<TripItinerary> {
  const response = await ai.interactions.create(
    {
      model: GEMINI_MODEL,

      system_instruction:
        "You are TripWise. Generate accurate, practical travel " +
        "itineraries. Follow the supplied JSON schema strictly. " +
        "Return complete JSON only. Never omit required fields.",

      input: buildPrompt(request, duration, correction),

      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: geminiResponseSchema,
      },

      generation_config: {
        temperature: 0.2,
        max_output_tokens: MAX_OUTPUT_TOKENS,
      },

      store: false,
    },
    {
      timeout_ms: 24000,
      retries: { strategy: "none" },
    }
  );

  if (response.status !== "completed") {
    throw new InvalidItineraryError(
      `Gemini did not complete generation. Status: ${response.status}`
    );
  }

  const output = response.output_text;

  if (!output || !output.trim()) {
    throw new InvalidItineraryError(
      "Gemini returned an empty response."
    );
  }

  const responseJson = parseGeminiJson(output);

  const parsed = tripItinerarySchema.safeParse(responseJson);

  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    console.error(
      "Gemini itinerary validation failed:",
      JSON.stringify(issues, null, 2)
    );

    throw new InvalidItineraryError(
      `Schema validation failed: ${issues
        .slice(0, 8)
        .map((issue) => `${issue.field}: ${issue.message}`)
        .join("; ")}`
    );
  }

  return normalizeItinerary(parsed.data, request);
}

/**
 * Main public function.
 * Retries once only when Gemini returns an invalid itinerary.
 */
export async function generateTripItinerary(
  request: TripGenerationRequest
): Promise<TripItinerary> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new GeminiConfigurationError();
  }

  const duration = getTripDurationDays(
    request.startDate,
    request.endDate
  );

  if (duration < 2 || duration > 21) {
    throw new InvalidItineraryError(
      "The requested trip duration is invalid."
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      console.info(
        `TripWise Gemini generation attempt ${attempt}/${MAX_ATTEMPTS}`
      );

      const itinerary = await generateOnce(
        ai,
        request,
        duration,
        attempt > 1
          ? getValidationMessage(lastError)
          : undefined
      );

      console.info("TripWise itinerary generated successfully.");

      return itinerary;
    } catch (error: unknown) {
      lastError = error;

      if (!(error instanceof InvalidItineraryError)) {
        throw error;
      }

      console.error(
        `TripWise invalid itinerary on attempt ${attempt}:`,
        error.message
      );

      if (attempt === MAX_ATTEMPTS) {
        break;
      }
    }
  }

  throw new InvalidItineraryError(
    `Gemini failed to generate a valid itinerary after ${MAX_ATTEMPTS} attempts. ${getValidationMessage(lastError)}`
  );
}
