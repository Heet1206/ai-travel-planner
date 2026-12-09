import { apiErrorResponse, readBoundedJsonBody } from "@/lib/api-utils";
import {
  getAuthenticatedUser,
  updateAuthenticatedUserProfile,
} from "@/lib/auth-user";
import { updateProfileSchema } from "@/lib/trip-itinerary";
import { getUserTripStats } from "@/lib/trips";

const MAX_PROFILE_BODY_BYTES = 8 * 1024;

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return apiErrorResponse(
        "Please sign in to view your profile.",
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }

    const stats = await getUserTripStats(user._id);

    return Response.json({
      success: true,
      profile: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        createdAt: user.createdAt,
      },
      stats,
    });
  } catch (error: unknown) {
    console.error("Failed to fetch profile:", error);
    return apiErrorResponse(
      "Unable to load your profile right now. Please try again.",
      500,
      "PROFILE_FETCH_FAILED"
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return apiErrorResponse(
        "Please sign in to update your profile.",
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }

    const bodyResult = await readBoundedJsonBody(
      request,
      MAX_PROFILE_BODY_BYTES
    );
    if (bodyResult.kind === "too-large") {
      return apiErrorResponse(
        "Profile update payload is too large.",
        413,
        "REQUEST_TOO_LARGE"
      );
    }
    if (bodyResult.kind === "invalid") {
      return apiErrorResponse(
        "Please send valid profile details.",
        400,
        "INVALID_JSON"
      );
    }

    const parsed = updateProfileSchema.safeParse(bodyResult.body);
    if (!parsed.success) {
      return Response.json(
        {
          success: false,
          error: {
            code: "INVALID_PROFILE_DETAILS",
            message:
              parsed.error.issues[0]?.message ??
              "Please enter a valid profile name.",
          },
        },
        { status: 400 }
      );
    }

    const updated = await updateAuthenticatedUserProfile(user._id, parsed.data);
    if (!updated) {
      return apiErrorResponse("User account not found.", 404, "USER_NOT_FOUND");
    }

    return Response.json({
      success: true,
      profile: {
        id: user.id,
        name: updated.name,
        email: user.email,
        image: user.image,
      },
    });
  } catch (error: unknown) {
    console.error("Failed to update profile:", error);
    return apiErrorResponse(
      "Unable to update your profile right now. Please try again.",
      500,
      "PROFILE_UPDATE_FAILED"
    );
  }
}
