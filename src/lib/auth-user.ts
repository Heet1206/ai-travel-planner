import "server-only";

import { ObjectId } from "mongodb";
import { auth } from "@/auth";
import getMongoClient from "./mongodb-client";

export interface AuthenticatedUser {
  _id: ObjectId;
  id: string;
  name: string;
  email: string;
  image: string | null;
  createdAt: string | null;
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  const rawId = session?.user?.id;

  if (!rawId || !ObjectId.isValid(rawId)) {
    return null;
  }

  const client = await getMongoClient();
  const db = client.db("tripwise");
  const user = await db.collection("users").findOne(
    { _id: new ObjectId(rawId) },
    { projection: { _id: 1, name: 1, email: 1, image: 1, createdAt: 1 } }
  );

  if (!user || !(user._id instanceof ObjectId)) {
    return null;
  }

  return {
    _id: user._id,
    id: user._id.toString(),
    name:
      typeof user.name === "string" && user.name.trim()
        ? user.name.trim()
        : session.user?.name?.trim() || "TripWise Traveler",
    email:
      typeof user.email === "string"
        ? user.email
        : session.user?.email ?? "",
    image: typeof user.image === "string" ? user.image : null,
    createdAt:
      user.createdAt instanceof Date ? user.createdAt.toISOString() : null,
  };
}

export async function updateAuthenticatedUserProfile(
  userId: ObjectId,
  updates: { name: string }
): Promise<{ name: string; updatedAt: string } | null> {
  const client = await getMongoClient();
  const db = client.db("tripwise");
  const now = new Date();

  const result = await db.collection("users").updateOne(
    { _id: userId },
    {
      $set: {
        name: updates.name,
        updatedAt: now,
      },
    }
  );

  if (result.matchedCount === 0) {
    return null;
  }

  return {
    name: updates.name,
    updatedAt: now.toISOString(),
  };
}
