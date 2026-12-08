import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError } from "@google/genai";
import {
  calculateBudgetTotal,
  getTripDurationDays,
  tripGenerationRequestSchema,
} from "../src/lib/trip-itinerary.ts";
import { classifyGeminiFailure } from "../src/lib/gemini-errors.ts";

function futureDate(offsetDays) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function validRequest(overrides = {}) {
  return {
    destination: "Goa, India",
    budget: 20000,
    travelers: 2,
    travelStyle: "Adventure",
    startDate: futureDate(5),
    endDate: futureDate(7),
    ...overrides,
  };
}

test("accepts a complete future trip request and calculates inclusive days", () => {
  const request = validRequest();
  const parsed = tripGenerationRequestSchema.safeParse(request);

  assert.equal(parsed.success, true);
  assert.equal(
    getTripDurationDays(request.startDate, request.endDate),
    3
  );
});

test("rejects a missing destination", () => {
  const parsed = tripGenerationRequestSchema.safeParse(
    validRequest({ destination: "" })
  );

  assert.equal(parsed.success, false);
});

test("rejects invalid, past, and reversed travel dates", () => {
  const invalidDate = tripGenerationRequestSchema.safeParse(
    validRequest({ startDate: "2027-02-30" })
  );
  const pastDate = tripGenerationRequestSchema.safeParse(
    validRequest({ startDate: "2020-01-01" })
  );
  const reversedDates = tripGenerationRequestSchema.safeParse(
    validRequest({ startDate: futureDate(8), endDate: futureDate(7) })
  );

  assert.equal(invalidDate.success, false);
  assert.equal(pastDate.success, false);
  assert.equal(reversedDates.success, false);
});

test("rejects trips longer than the generation limit", () => {
  const parsed = tripGenerationRequestSchema.safeParse(
    validRequest({ startDate: futureDate(5), endDate: futureDate(26) })
  );

  assert.equal(parsed.success, false);
});

test("calculates a budget total from all six trip categories", () => {
  const total = calculateBudgetTotal({
    accommodation: 7000,
    food: 4000,
    transportation: 3000,
    activities: 2500,
    shopping: 1500,
    other: 2000,
    total: 0,
  });

  assert.equal(total, 20000);
});

test("maps Gemini quota and credential errors without exposing provider messages", () => {
  assert.equal(
    classifyGeminiFailure(new ApiError({ message: "quota details", status: 429 })),
    "quota"
  );
  assert.equal(
    classifyGeminiFailure(
      new ApiError({ message: "credential details", status: 403 })
    ),
    "credentials"
  );
});
