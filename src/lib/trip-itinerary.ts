import { z } from "zod";

export const MAX_TRIP_DAYS = 21;

export const travelStyles = [
  "Adventure",
  "Relaxation",
  "Luxury",
  "Budget",
  "Family",
  "Romantic",
  "Couple",
  "Solo",
  "Culture & History",
  "Food & Sightseeing",
] as const;

function isoDateTimestamp(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(timestamp)) return null;
  return new Date(timestamp).toISOString().slice(0, 10) === value
    ? timestamp
    : null;
}

export const tripGenerationRequestSchema = z
  .object({
    destination: z.string().trim().min(2).max(100),
    budget: z.coerce.number().int().min(1).max(100_000_000),
    travelers: z.coerce.number().int().min(1).max(12),
    travelStyle: z.enum(travelStyles),
    startDate: z.string(),
    endDate: z.string(),
    dietaryPreferences: z.string().trim().max(300).default(""),
    interests: z.string().trim().max(500).default(""),
    specialRequests: z.string().trim().max(500).default(""),
  })
  .superRefine((trip, context) => {
    const startTimestamp = isoDateTimestamp(trip.startDate);
    const endTimestamp = isoDateTimestamp(trip.endDate);

    if (startTimestamp === null) {
      context.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Enter a valid departure date.",
      });
    } else if (trip.startDate < new Date().toISOString().slice(0, 10)) {
      context.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Departure date cannot be in the past.",
      });
    }

    if (endTimestamp === null) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Enter a valid return date.",
      });
    }

    if (
      startTimestamp !== null &&
      endTimestamp !== null &&
      endTimestamp <= startTimestamp
    ) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Return date must be after the departure date.",
      });
    } else if (startTimestamp !== null && endTimestamp !== null) {
      const duration =
        Math.round((endTimestamp - startTimestamp) / 86_400_000) + 1;
      if (duration > MAX_TRIP_DAYS) {
        context.addIssue({
          code: "custom",
          path: ["endDate"],
          message: `Trips can be up to ${MAX_TRIP_DAYS} days for one itinerary.`,
        });
      }
    }
  });

export type TripGenerationRequest = z.infer<
  typeof tripGenerationRequestSchema
>;

const moneyAmountSchema = z.number().int().min(0).max(100_000_000);

const itineraryActivitySchema = z.object({
  time: z.string().min(1).max(40),
  title: z.string().min(2).max(120),
  description: z.string().min(5).max(500),
  estimatedMinutes: z.number().int().min(15).max(720),
  estimatedCost: moneyAmountSchema,
  attractions: z.array(z.string().min(2).max(120)).min(1).max(4),
  transportation: z.string().min(2).max(240),
});

const restaurantSuggestionSchema = z.object({
  name: z.string().min(2).max(120),
  cuisine: z.string().min(2).max(80),
  suggestion: z.string().min(5).max(240),
});

export const tripItinerarySchema = z.object({
  tripOverview: z.object({
    destination: z.string().min(2).max(100),
    startDate: z.string(),
    endDate: z.string(),
    duration: z.number().int().min(2).max(MAX_TRIP_DAYS),
    travelers: z.number().int().min(1).max(12),
    travelStyle: z.enum(travelStyles),
    totalEstimatedBudget: moneyAmountSchema,
    requestedBudget: moneyAmountSchema,
    currency: z.enum(["INR"]),
    description: z.string().min(10).max(600),
    budgetAssessment: z.enum(["within_budget", "tight_budget", "over_budget"]),
    budgetExplanation: z.string().min(5).max(500),
  }),
  budgetBreakdown: z.object({
    accommodation: moneyAmountSchema,
    food: moneyAmountSchema,
    transportation: moneyAmountSchema,
    activities: moneyAmountSchema,
    shopping: moneyAmountSchema,
    other: moneyAmountSchema,
    total: moneyAmountSchema,
  }),
  days: z
    .array(
      z.object({
        dayNumber: z.number().int().min(1).max(MAX_TRIP_DAYS),
        date: z.string(),
        title: z.string().min(2).max(140),
        morning: z.array(itineraryActivitySchema).min(1).max(3),
        afternoon: z.array(itineraryActivitySchema).min(1).max(3),
        evening: z.array(itineraryActivitySchema).min(1).max(3),
        restaurants: z.array(restaurantSuggestionSchema).min(1).max(3),
        travelTips: z.array(z.string().min(5).max(240)).min(1).max(5),
      })
    )
    .min(1)
    .max(MAX_TRIP_DAYS),
  travelRecommendations: z.object({
    famousAttractions: z.array(z.string().min(5).max(240)).min(1).max(6),
    localExperiences: z.array(z.string().min(5).max(240)).min(1).max(6),
    foodRecommendations: z.array(z.string().min(5).max(240)).min(1).max(6),
    culturalExperiences: z.array(z.string().min(5).max(240)).min(1).max(6),
    budgetSavingTips: z.array(z.string().min(5).max(240)).min(1).max(6),
    safetyTips: z.array(z.string().min(5).max(240)).min(1).max(6),
  }),
});

export type TripItinerary = z.infer<typeof tripItinerarySchema>;
export type TravelStyle = (typeof travelStyles)[number];

export const tripTimeStatuses = ["upcoming", "ongoing", "completed"] as const;
export type TripTimeStatus = (typeof tripTimeStatuses)[number];

export const tripDocumentStatuses = [
  "planned",
  "upcoming",
  "ongoing",
  "completed",
  "archived",
] as const;
export type TripDocumentStatus = (typeof tripDocumentStatuses)[number];

export function normalizeTagList(
  value: string | string[] | undefined,
  maxItems = 20
): string[] {
  if (!value) return [];
  const rawItems = Array.isArray(value) ? value : value.split(",");
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of rawItems) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const normalized = trimmed.slice(0, 60);
    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(normalized);
    if (result.length >= maxItems) break;
  }

  return result;
}

export function getTripTimeStatus(
  startDate: string,
  endDate: string,
  referenceDate: Date = new Date()
): TripTimeStatus {
  const todayUtc = referenceDate.toISOString().slice(0, 10);
  if (endDate < todayUtc) return "completed";
  if (startDate > todayUtc) return "upcoming";
  return "ongoing";
}

export const saveTripRequestSchema = z
  .object({
    destination: z.string().trim().min(2).max(100).optional(),
    country: z.string().trim().max(80).optional(),
    budget: z.coerce.number().int().min(1).max(100_000_000).optional(),
    currency: z.enum(["INR"]).optional(),
    travelers: z.coerce.number().int().min(1).max(12).optional(),
    travelStyle: z.enum(travelStyles).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    interests: z
      .union([
        z.string().trim().max(500),
        z.array(z.string().trim().min(1).max(60)).max(20),
      ])
      .optional(),
    dietaryPreferences: z
      .union([
        z.string().trim().max(300),
        z.array(z.string().trim().min(1).max(60)).max(20),
      ])
      .optional(),
    specialRequests: z.string().trim().max(500).optional(),
    itinerary: tripItinerarySchema,
  })
  .superRefine((payload, context) => {
    const overview = payload.itinerary.tripOverview;
    const startTimestamp = isoDateTimestamp(overview.startDate);
    const endTimestamp = isoDateTimestamp(overview.endDate);

    if (startTimestamp === null) {
      context.addIssue({
        code: "custom",
        path: ["itinerary", "tripOverview", "startDate"],
        message: "Itinerary has an invalid start date.",
      });
    }

    if (endTimestamp === null) {
      context.addIssue({
        code: "custom",
        path: ["itinerary", "tripOverview", "endDate"],
        message: "Itinerary has an invalid end date.",
      });
    }

    if (startTimestamp !== null && endTimestamp !== null) {
      if (endTimestamp <= startTimestamp) {
        context.addIssue({
          code: "custom",
          path: ["itinerary", "tripOverview", "endDate"],
          message: "Return date must be after the departure date.",
        });
      } else {
        const expectedDuration =
          Math.round((endTimestamp - startTimestamp) / 86_400_000) + 1;
        if (
          overview.duration !== expectedDuration ||
          payload.itinerary.days.length !== expectedDuration
        ) {
          context.addIssue({
            code: "custom",
            path: ["itinerary", "days"],
            message: "Itinerary days do not match the trip duration.",
          });
        }
      }
    }

    if (
      payload.startDate !== undefined &&
      isoDateTimestamp(payload.startDate) === null
    ) {
      context.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Enter a valid departure date.",
      });
    }

    if (
      payload.endDate !== undefined &&
      isoDateTimestamp(payload.endDate) === null
    ) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Enter a valid return date.",
      });
    }
  });

export type SaveTripRequest = z.infer<typeof saveTripRequestSchema>;

export const updateTripRequestSchema = z
  .object({
    country: z.string().trim().max(80).optional(),
    interests: z
      .union([
        z.string().trim().max(500),
        z.array(z.string().trim().min(1).max(60)).max(20),
      ])
      .optional(),
    dietaryPreferences: z
      .union([
        z.string().trim().max(300),
        z.array(z.string().trim().min(1).max(60)).max(20),
      ])
      .optional(),
    specialRequests: z.string().trim().max(500).optional(),
    status: z.enum(tripDocumentStatuses).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export type UpdateTripRequest = z.infer<typeof updateTripRequestSchema>;

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(60, "Name cannot exceed 60 characters."),
});

export type UpdateProfileRequest = z.infer<typeof updateProfileSchema>;

export interface SavedTripSummary {
  id: string;
  destination: string;
  country: string;
  budget: number;
  currency: "INR";
  travelers: number;
  travelStyle: TravelStyle;
  startDate: string;
  endDate: string;
  duration: number;
  totalEstimatedBudget: number;
  budgetAssessment: TripItinerary["tripOverview"]["budgetAssessment"];
  description: string;
  interests: string[];
  dietaryPreferences: string[];
  specialRequests: string;
  status: TripDocumentStatus;
  timeStatus: TripTimeStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SavedTrip extends SavedTripSummary {
  itinerary: TripItinerary;
}

export function calculateBudgetTotal(
  breakdown: TripItinerary["budgetBreakdown"]
) {
  return (
    breakdown.accommodation +
    breakdown.food +
    breakdown.transportation +
    breakdown.activities +
    breakdown.shopping +
    breakdown.other
  );
}

export function getTripDurationDays(startDate: string, endDate: string) {
  const startTimestamp = isoDateTimestamp(startDate);
  const endTimestamp = isoDateTimestamp(endDate);
  if (startTimestamp === null || endTimestamp === null) return 0;

  return Math.round((endTimestamp - startTimestamp) / 86_400_000) + 1;
}
