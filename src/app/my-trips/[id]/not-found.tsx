import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import SiteHeader from "@/app/components/site-header";

export default function TripNotFound() {
  return (
    <div className="page-shell">
      <SiteHeader />
      <main className="trip-details-page">
        <section className="trip-details-container">
          <div className="my-trips-empty">
            <span className="my-trips-empty-icon" aria-hidden="true">
              <Compass size={26} />
            </span>
            <h1>Trip not found</h1>
            <p>
              This itinerary does not exist or is not available under your
              TripWise account.
            </p>
            <div className="trip-not-found-actions">
              <Link href="/my-trips" className="primary-button">
                <ArrowLeft size={16} aria-hidden="true" />
                Back to My Trips
              </Link>
              <Link href="/#planner" className="secondary-button">
                Plan a new trip
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
