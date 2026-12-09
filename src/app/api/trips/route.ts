import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth-user";
import { apiErrorResponse, readBoundedJsonBody } from "@/lib/api-utils";
import {
  saveTripRequestSchema,
  tripTimeStatuses,
} from "@/lib/trip-itinerary";
import { createSavedTrip, getUserTrips } from "@/lib/trips";

const MAX_SAVE_BODY_BYTES = 512 * 1024;

const listQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(["all", ...tripTimeStatuses]).optional(),
  sort: z.enum(["newest", "oldest", "startDate"]).optional(),
});

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return apiErrorResponse(
        "Please sign in to view your saved trips.",
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }

    const url = new URL(request.url);
    const parsedQuery = listQuerySchema.safeParse({
      search: url.searchParams.get("search") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
    });

    if (!parsedQuery.success) {
      return apiErrorResponse(
        "Invalid trip filter or sort parameter.",
        400,
        "INVALID_QUERY_PARAMS"
      );
    }

    const trips = await getUserTrips(user._id, parsedQuery.data);
    return Response.json({ success: true, trips });
  } catch (error: unknown) {
    console.error("Failed to fetch saved trips:", error);
    return apiErrorResponse(
      "Unable to load your saved trips right now. Please try again.",
      500,
      "TRIPS_FETCH_FAILED"
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return apiErrorResponse(
        "Please sign in before saving a trip.",
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }

    const bodyResult = await readBoundedJsonBody(request, MAX_SAVE_BODY_BYTES);
    if (bodyResult.kind === "too-large") {
      return apiErrorResponse(
        "Trip payload is too large to save.",
        413,
        "REQUEST_TOO_LARGE"
      );
    }

    if (bodyResult.kind === "invalid") {
      return apiErrorResponse(
        "Please send a valid trip itinerary payload.",
        400,
        "INVALID_JSON"
      );
    }

    const parsed = saveTripRequestSchema.safeParse(bodyResult.body);
    if (!parsed.success) {
      return Response.json(
        {
          success: false,
          error: {
            code: "INVALID_TRIP_PAYLOAD",
            message:
              parsed.error.issues[0]?.message ??
              "The trip itinerary data is invalid.",
            issues: parsed.error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
          },
        },
        { status: 400 }
      );
    }

    const savedTrip = await createSavedTrip(user._id, parsed.data);
    return Response.json({ success: true, trip: savedTrip }, { status: 201 });
  } catch (error: unknown) {
    console.error("Failed to save trip:", error);
    return apiErrorResponse(
      "Unable to save your trip right now. Please try again.",
      500,
      "TRIP_SAVE_FAILED"
    );
  }
}
