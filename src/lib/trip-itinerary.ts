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
