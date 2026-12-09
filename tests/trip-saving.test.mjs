import assert from "node:assert/strict";
import { test } from "node:test";
import { saveTripRequestSchema } from "../src/lib/trip-itinerary.ts";
import { getSafeCallbackUrl } from "../src/lib/formatters.ts";

function buildValidItinerary(overrides = {}) {
  return {
    tripOverview: {
      destination: "Goa, India",
      startDate: "2027-01-10",
      endDate: "2027-01-11",
      duration: 2,
      travelers: 2,
      travelStyle: "Adventure",
      totalEstimatedBudget: 18500,
      requestedBudget: 20000,
      currency: "INR",
      description: "A balanced coastal escape with beaches, forts, and local seafood.",
      budgetAssessment: "within_budget",
      budgetExplanation: "Estimated costs fit comfortably inside your group budget.",
    },
    budgetBreakdown: {
      accommodation: 7000,
      food: 4500,
      transportation: 2500,
      activities: 2500,
      shopping: 1000,
      other: 1000,
      total: 18500,
    },
    days: [
      {
        dayNumber: 1,
        date: "2027-01-10",
        title: "North Goa beaches and fort views",
        morning: [
          {
            time: "09:00 AM",
            title: "Chapora Fort Morning Walk",
            description: "Walk up to Chapora Fort for sweeping coastal views.",
            estimatedMinutes: 90,
            estimatedCost: 200,
            attractions: ["Chapora Fort"],
            transportation: "Scooter rental or local taxi",
          },
        ],
        afternoon: [
          {
            time: "01:30 PM",
            title: "Vagator Beach Relaxing Afternoon",
            description: "Spend the afternoon along the red cliffs of Vagator.",
            estimatedMinutes: 150,
            estimatedCost: 800,
            attractions: ["Vagator Beach"],
            transportation: "Short walk or scooter ride",
          },
        ],
        evening: [
          {
            time: "06:00 PM",
            title: "Anjuna Sunset Promenade",
            description: "Catch sunset by the shore and browse nearby stalls.",
            estimatedMinutes: 120,
            estimatedCost: 1000,
            attractions: ["Anjuna Beach"],
            transportation: "Taxi or scooter",
          },
        ],
        restaurants: [
          {
            name: "Vinayak Family Restaurant",
            cuisine: "Goan",
            suggestion: "Try the traditional Goan fish thali for lunch.",
          },
        ],
        travelTips: [
          "Carry sunscreen and drinking water for daytime fort visits.",
        ],
      },
      {
        dayNumber: 2,
        date: "2027-01-11",
        title: "Old Goa heritage and Panjim",
        morning: [
          {
            time: "09:30 AM",
            title: "Basilica of Bom Jesus",
            description: "Explore historic churches and architecture in Old Goa.",
            estimatedMinutes: 120,
            estimatedCost: 300,
            attractions: ["Basilica of Bom Jesus"],
            transportation: "Local cab from hotel",
          },
        ],
        afternoon: [
          {
            time: "02:00 PM",
            title: "Fontainhas Latin Quarter Stroll",
            description: "Walk through pastel heritage lanes in Panjim.",
            estimatedMinutes: 120,
            estimatedCost: 600,
            attractions: ["Fontainhas"],
            transportation: "Short auto-rickshaw ride",
          },
        ],
        evening: [
          {
            time: "06:30 PM",
            title: "Miramar Beach Evening",
            description: "Enjoy an easy evening walk before heading back.",
            estimatedMinutes: 90,
            estimatedCost: 500,
            attractions: ["Miramar Beach"],
            transportation: "Auto-rickshaw or taxi",
          },
        ],
        restaurants: [
          {
            name: "Mum's Kitchen",
            cuisine: "Goan Heritage",
            suggestion: "Great spot for traditional Goan curries and desserts.",
          },
        ],
        travelTips: ["Wear modest attire when visiting heritage churches."],
      },
    ],
    travelRecommendations: {
      famousAttractions: ["Basilica of Bom Jesus and Aguada Fort"],
      localExperiences: ["Sunset walk in Fontainhas Latin Quarter"],
      foodRecommendations: ["Goan fish thali and bebinca dessert"],
      culturalExperiences: ["Explore Portuguese-era architecture in Old Goa"],
      budgetSavingTips: ["Use pre-paid taxi stands or rent scooters for short hops"],
      safetyTips: ["Swim only in lifeguard-monitored beach zones"],
    },
    ...overrides,
  };
}

test("accepts valid save trip payload and strips client-supplied userId", () => {
  const itinerary = buildValidItinerary();
  const parsed = saveTripRequestSchema.safeParse({
    destination: itinerary.tripOverview.destination,
    budget: itinerary.tripOverview.requestedBudget,
    travelers: itinerary.tripOverview.travelers,
    travelStyle: itinerary.tripOverview.travelStyle,
    startDate: itinerary.tripOverview.startDate,
    endDate: itinerary.tripOverview.endDate,
    userId: "64b000000000000000000001",
    itinerary,
  });

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal("userId" in parsed.data, false);
  }
});

test("rejects save payload when day count mismatches itinerary duration", () => {
  const itinerary = buildValidItinerary();
  const parsed = saveTripRequestSchema.safeParse({
    itinerary: {
      ...itinerary,
      days: itinerary.days.slice(0, 1),
    },
  });

  assert.equal(parsed.success, false);
});

test("sanitizes callbackUrl values against open redirects", () => {
  assert.equal(getSafeCallbackUrl("/#planner"), "/#planner");
  assert.equal(getSafeCallbackUrl("/my-trips"), "/my-trips");
  assert.equal(getSafeCallbackUrl("//evil.example.com"), "/");
  assert.equal(getSafeCallbackUrl("https://evil.example.com"), "/");
  assert.equal(getSafeCallbackUrl("/\\evil.example.com"), "/");
  assert.equal(getSafeCallbackUrl(null), "/");
});
