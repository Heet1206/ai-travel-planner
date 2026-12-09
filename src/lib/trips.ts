import "server-only";

import { ObjectId, type Collection, type Sort, type WithId } from "mongodb";
import getMongoClient from "./mongodb-client";
import {
  getTripTimeStatus,
  normalizeTagList,
  type SaveTripRequest,
  type SavedTrip,
  type SavedTripSummary,
  type TravelStyle,
  type TripDocumentStatus,
  type TripItinerary,
  type TripTimeStatus,
  type UpdateTripRequest,
} from "./trip-itinerary";

export interface TripDocument {
  _id?: ObjectId;
  userId: ObjectId;
  destination: string;
  country?: string;
  budget: number;
  currency?: "INR";
  travelers: number;
  travelStyle: TravelStyle;
  startDate: Date | string;
  endDate: Date | string;
  interests?: string[];
  dietaryPreferences?: string[];
  specialRequests?: string;
  itinerary: TripItinerary;
  status?: TripDocumentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserTripStats {
  totalTrips: number;
  upcomingTrips: number;
  ongoingTrips: number;
  completedTrips: number;
  recentDestinations: string[];
  recentTrips: SavedTripSummary[];
}

export type TripSortOption = "newest" | "oldest" | "startDate";

type TripSummaryProjection = Pick<
  WithId<TripDocument>,
  | "_id"
  | "destination"
  | "country"
  | "budget"
  | "currency"
  | "travelers"
  | "travelStyle"
  | "startDate"
  | "endDate"
  | "interests"
  | "dietaryPreferences"
  | "specialRequests"
  | "status"
  | "createdAt"
  | "updatedAt"
> & {
  itinerary: {
    tripOverview: TripItinerary["tripOverview"];
  };
};

let indexReadyPromise: Promise<void> | null = null;

async function getTripsCollection(): Promise<Collection<TripDocument>> {
  const client = await getMongoClient();
  const db = client.db("tripwise");
  const collection = db.collection<TripDocument>("trips");

  if (!indexReadyPromise) {
    indexReadyPromise = Promise.all([
      collection.createIndex({ userId: 1, createdAt: -1 }),
      collection.createIndex({ userId: 1, startDate: 1 }),
      collection.createIndex({ userId: 1, _id: 1 }),
    ])
      .then(() => undefined)
      .catch((error: unknown) => {
        indexReadyPromise = null;
        throw error;
      });
  }

  await indexReadyPromise;
  return collection;
}

function toIsoDateString(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function toUtcMidnightDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

function inferCountryFromDestination(destination: string): string {
  const parts = destination
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length >= 2 ? parts[parts.length - 1] : "";
}

function serializeTripSummary(doc: TripSummaryProjection): SavedTripSummary {
  const overview = doc.itinerary.tripOverview;
  const startDate = toIsoDateString(doc.startDate);
  const endDate = toIsoDateString(doc.endDate);
  const timeStatus = getTripTimeStatus(startDate, endDate);

  return {
    id: doc._id.toString(),
    destination: doc.destination,
    country: doc.country ?? inferCountryFromDestination(doc.destination),
    budget: doc.budget,
    currency: doc.currency ?? overview.currency ?? "INR",
    travelers: doc.travelers,
    travelStyle: doc.travelStyle,
    startDate,
    endDate,
    duration: overview.duration,
    totalEstimatedBudget: overview.totalEstimatedBudget,
    budgetAssessment: overview.budgetAssessment,
    description: overview.description,
    interests: Array.isArray(doc.interests) ? doc.interests : [],
    dietaryPreferences: Array.isArray(doc.dietaryPreferences)
      ? doc.dietaryPreferences
      : [],
    specialRequests:
      typeof doc.specialRequests === "string" ? doc.specialRequests : "",
    status: doc.status ?? timeStatus,
    timeStatus,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function serializeSavedTrip(doc: WithId<TripDocument>): SavedTrip {
  return {
    ...serializeTripSummary(doc),
    itinerary: doc.itinerary,
  };
}

export async function createSavedTrip(
  userId: ObjectId,
  input: SaveTripRequest
): Promise<SavedTrip> {
  const trips = await getTripsCollection();
  const overview = input.itinerary.tripOverview;
  const now = new Date();
  const destination = input.destination ?? overview.destination;
  const startDateIso = input.startDate ?? overview.startDate;
  const endDateIso = input.endDate ?? overview.endDate;
  const timeStatus = getTripTimeStatus(startDateIso, endDateIso, now);

  const document: TripDocument = {
    userId,
    destination,
    country: input.country?.trim() || inferCountryFromDestination(destination),
    budget: input.budget ?? overview.requestedBudget,
    currency: input.currency ?? overview.currency ?? "INR",
    travelers: input.travelers ?? overview.travelers,
    travelStyle: input.travelStyle ?? overview.travelStyle,
    startDate: toUtcMidnightDate(startDateIso),
    endDate: toUtcMidnightDate(endDateIso),
    interests: normalizeTagList(input.interests),
    dietaryPreferences: normalizeTagList(input.dietaryPreferences),
    specialRequests: input.specialRequests?.trim() ?? "",
    itinerary: input.itinerary,
    status: timeStatus,
    createdAt: now,
    updatedAt: now,
  };

  const result = await trips.insertOne(document);

  return serializeSavedTrip({
    ...document,
    _id: result.insertedId,
  });
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getUserTrips(
  userId: ObjectId,
  options?: {
    limit?: number;
    search?: string;
    status?: TripTimeStatus | "all";
    sort?: TripSortOption;
  }
): Promise<SavedTripSummary[]> {
  const trips = await getTripsCollection();

  const filter: Record<string, unknown> = { userId };
  const trimmedSearch = options?.search?.trim();
  if (trimmedSearch) {
    filter.destination = {
      $regex: escapeRegex(trimmedSearch),
      $options: "i",
    };
  }

  const sortDirection: Sort =
    options?.sort === "oldest"
      ? { createdAt: 1 }
      : options?.sort === "startDate"
        ? { startDate: 1, createdAt: -1 }
        : { createdAt: -1 };

  const cursor = trips
    .find(filter, {
      projection: {
        _id: 1,
        destination: 1,
        country: 1,
        budget: 1,
        currency: 1,
        travelers: 1,
        travelStyle: 1,
        startDate: 1,
        endDate: 1,
        interests: 1,
        dietaryPreferences: 1,
        specialRequests: 1,
        status: 1,
        "itinerary.tripOverview": 1,
        createdAt: 1,
        updatedAt: 1,
      },
    })
    .sort(sortDirection);

  const docs = (await cursor.toArray()) as unknown as TripSummaryProjection[];
  let serialized = docs.map(serializeTripSummary);

  if (options?.sort === "startDate") {
    serialized.sort((a, b) => a.startDate.localeCompare(b.startDate));
  }

  if (options?.status && options.status !== "all") {
    serialized = serialized.filter(
      (trip) => trip.timeStatus === options.status
    );
  }

  if (options?.limit && options.limit > 0) {
    serialized = serialized.slice(0, options.limit);
  }

  return serialized;
}

export async function getUserTripsCount(userId: ObjectId): Promise<number> {
  const trips = await getTripsCollection();
  return trips.countDocuments({ userId });
}

export async function getUserTripStats(
  userId: ObjectId
): Promise<UserTripStats> {
  const allTrips = await getUserTrips(userId, { sort: "newest" });
  let upcomingTrips = 0;
  let ongoingTrips = 0;
  let completedTrips = 0;
  const seenDestinations = new Set<string>();
  const recentDestinations: string[] = [];

  for (const trip of allTrips) {
    if (trip.timeStatus === "upcoming") upcomingTrips += 1;
    else if (trip.timeStatus === "ongoing") ongoingTrips += 1;
    else completedTrips += 1;

    const key = trip.destination.toLowerCase();
    if (!seenDestinations.has(key) && recentDestinations.length < 5) {
      seenDestinations.add(key);
      recentDestinations.push(trip.destination);
    }
  }

  return {
    totalTrips: allTrips.length,
    upcomingTrips,
    ongoingTrips,
    completedTrips,
    recentDestinations,
    recentTrips: allTrips.slice(0, 4),
  };
}

export async function getUserTripById(
  tripId: string,
  userId: ObjectId
): Promise<SavedTrip | null> {
  if (!ObjectId.isValid(tripId)) {
    return null;
  }

  const trips = await getTripsCollection();
  const doc = await trips.findOne({
    _id: new ObjectId(tripId),
    userId,
  });

  if (!doc) {
    return null;
  }

  return serializeSavedTrip(doc);
}

export async function updateUserTripById(
  tripId: string,
  userId: ObjectId,
  input: UpdateTripRequest
): Promise<SavedTrip | null> {
  if (!ObjectId.isValid(tripId)) {
    return null;
  }

  const trips = await getTripsCollection();
  const updates: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (input.country !== undefined) {
    updates.country = input.country;
  }
  if (input.interests !== undefined) {
    updates.interests = normalizeTagList(input.interests);
  }
  if (input.dietaryPreferences !== undefined) {
    updates.dietaryPreferences = normalizeTagList(input.dietaryPreferences);
  }
  if (input.specialRequests !== undefined) {
    updates.specialRequests = input.specialRequests;
  }
  if (input.status !== undefined) {
    updates.status = input.status;
  }

  const result = await trips.findOneAndUpdate(
    { _id: new ObjectId(tripId), userId },
    { $set: updates },
    { returnDocument: "after" }
  );

  if (!result) {
    return null;
  }

  return serializeSavedTrip(result);
}

export async function deleteUserTripById(
  tripId: string,
  userId: ObjectId
): Promise<boolean> {
  if (!ObjectId.isValid(tripId)) {
    return false;
  }

  const trips = await getTripsCollection();
  const result = await trips.deleteOne({
    _id: new ObjectId(tripId),
    userId,
  });

  return result.deletedCount === 1;
}
