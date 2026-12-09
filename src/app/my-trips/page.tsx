import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Compass } from "lucide-react";
import SiteHeader from "@/app/components/site-header";
import MyTripsClient from "@/app/components/my-trips-client";
import { getAuthenticatedUser } from "@/lib/auth-user";
import { getUserTrips } from "@/lib/trips";
import { MyTripsLoadingView } from "./loading";

export default function MyTripsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  return (
    <div className="page-shell">
      <SiteHeader />
      <main className="my-trips-page">
        <section className="my-trips-container">
          <Suspense fallback={<MyTripsLoadingView />}>
            <MyTripsContent searchParams={searchParams} />
          </Suspense>
        </section>
      </main>
    </div>
  );
}

async function MyTripsContent({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login?callbackUrl=/my-trips");
  }

  const [{ search }, trips] = await Promise.all([
    searchParams,
    getUserTrips(user._id),
  ]);
  const initialSearch = typeof search === "string" ? search.trim() : "";

  return (
    <>
      <div className="my-trips-header">
        <div>
          <span className="eyebrow">
            <Compass size={14} aria-hidden="true" /> YOUR SAVED JOURNEYS
          </span>
          <h1>My Trips</h1>
          <p>
            {trips.length === 0
              ? "Keep all your AI-crafted itineraries organized in one place."
              : `You have ${trips.length} saved ${
                  trips.length === 1 ? "trip" : "trips"
                }, sorted newest first.`}
          </p>
        </div>

        <Link href="/#planner" className="primary-button my-trips-plan-btn">
          Plan a new trip
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>

      <MyTripsClient initialTrips={trips} initialSearch={initialSearch} />
    </>
  );
}
