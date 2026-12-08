
import { NextResponse } from "next/server";
import getMongoClient from "@/lib/mongodb-client";

export async function GET() {
  try {
    const client = await getMongoClient();

    await client.db("tripwise").command({ ping: 1 });

    return NextResponse.json({
      success: true,
      message: "Native MongoDB connection successful!",
      database: "tripwise",
    });
  } catch (error) {
    console.error("Native MongoDB test error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Native MongoDB connection failed",
        error:
          error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
