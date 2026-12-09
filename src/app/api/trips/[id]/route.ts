import { ObjectId } from "mongodb";
import { getAuthenticatedUser } from "@/lib/auth-user";
import { apiErrorResponse, readBoundedJsonBody } from "@/lib/api-utils";
import { updateTripRequestSchema } from "@/lib/trip-itinerary";
import {
  deleteUserTripById,
  getUserTripById,
  updateUserTripById,
} from "@/lib/trips";

const MAX_PATCH_BODY_BYTES = 32 * 1024;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return apiErrorResponse(
        "Please sign in to view this trip.",
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return apiErrorResponse("Invalid trip ID.", 400, "INVALID_TRIP_ID");
    }

    const trip = await getUserTripById(id, user._id);
    if (!trip) {
      return apiErrorResponse("Trip not found.", 404, "TRIP_NOT_FOUND");
    }

    return Response.json({ success: true, trip });
  } catch (error: unknown) {
    console.error("Failed to load trip:", error);
    return apiErrorResponse(
      "Unable to load this trip right now. Please try again.",
      500,
      "TRIP_FETCH_FAILED"
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return apiErrorResponse(
        "Please sign in to update this trip.",
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return apiErrorResponse("Invalid trip ID.", 400, "INVALID_TRIP_ID");
    }

    const bodyResult = await readBoundedJsonBody(request, MAX_PATCH_BODY_BYTES);
    if (bodyResult.kind === "too-large") {
      return apiErrorResponse(
        "Update payload is too large.",
        413,
        "REQUEST_TOO_LARGE"
      );
    }
    if (bodyResult.kind === "invalid") {
      return apiErrorResponse(
        "Please send valid trip update details.",
        400,
        "INVALID_JSON"
      );
    }

    const parsed = updateTripRequestSchema.safeParse(bodyResult.body);
    if (!parsed.success) {
      return Response.json(
        {
          success: false,
          error: {
            code: "INVALID_TRIP_UPDATE",
            message:
              parsed.error.issues[0]?.message ??
              "The trip update details are invalid.",
          },
        },
        { status: 400 }
      );
    }

    const updatedTrip = await updateUserTripById(id, user._id, parsed.data);
    if (!updatedTrip) {
      return apiErrorResponse("Trip not found.", 404, "TRIP_NOT_FOUND");
    }

    return Response.json({ success: true, trip: updatedTrip });
  } catch (error: unknown) {
    console.error("Failed to update trip:", error);
    return apiErrorResponse(
      "Unable to update this trip right now. Please try again.",
      500,
      "TRIP_UPDATE_FAILED"
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return apiErrorResponse(
        "Please sign in to delete this trip.",
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return apiErrorResponse("Invalid trip ID.", 400, "INVALID_TRIP_ID");
    }

    const deleted = await deleteUserTripById(id, user._id);
    if (!deleted) {
      return apiErrorResponse("Trip not found.", 404, "TRIP_NOT_FOUND");
    }

    return Response.json({
      success: true,
      message: "Trip deleted successfully.",
      deletedId: id,
    });
  } catch (error: unknown) {
    console.error("Failed to delete trip:", error);
    return apiErrorResponse(
      "Unable to delete this trip right now. Please try again.",
      500,
      "TRIP_DELETE_FAILED"
    );
  }
}
