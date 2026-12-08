
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "../../../lib/mongodb";


export async function GET() {
  try {
    await connectDB();

    return NextResponse.json({
      success: true,
      message: "TripWise connected to MongoDB successfully!",
      database: mongoose.connection.name,
      readyState: mongoose.connection.readyState,
    });
  } catch (error) {
    console.error("MongoDB connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "MongoDB connection failed. Check server logs.",
      },
      { status: 500 }
    );
  }
}
