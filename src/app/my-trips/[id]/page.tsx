import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, LoaderCircle } from "lucide-react";
import SiteHeader from "@/app/components/site-header";
import TripDetailActions from "@/app/components/trip-detail-actions";
import TripResults from "@/app/components/trip-results";
import { getAuthenticatedUser } from "@/lib/auth-user";
import { formatIsoDate } from "@/lib/formatters";
import { getUserTripById } from "@/lib/trips";

function TripDetailsLoadingFallback() {
  return (
    <div className="my-trips-loading" role="status" aria-live="polite">
      <div className="my-trips-loading-banner">
        <LoaderCircle size={22} className="trip-spinner" aria-hidden="true" />
        <div>
          <strong>Loading your itinerary...</strong>
          <span>Preparing day-by-day plans and budget details.</span>
        </div>
      </div>
    </div>
  );
}

export default function TripDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="page-shell">
      <SiteHeader />
      <main className="trip-details-page">
        <section className="trip-details-container">
          <Suspense fallback={<TripDetailsLoadingFallback />}>
            <TripDetailsContent params={params} />
          </Suspense>
        </section>
      </main>
    </div>
  );
}

async function TripDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/my-trips/${id}`)}`);
  }

  const trip = await getUserTripById(id, user._id);
  if (!trip) {
    notFound();
  }

  return (
    <>
      <div className="trip-details-topbar">
        <div className="trip-details-breadcrumbs">
          <Link href="/my-trips" className="trip-details-back">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to My Trips
          </Link>
          <span className="trip-details-saved-date">
            <CalendarDays size={14} aria-hidden="true" />
            Saved on {formatIsoDate(trip.createdAt)}
          </span>
        </div>

        <TripDetailActions tripId={trip.id} destination={trip.destination} />
      </div>

      <TripResults
        itinerary={trip.itinerary}
        eyebrowLabel="SAVED ITINERARY"
      />
    </>
  );
}
