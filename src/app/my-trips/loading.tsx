import { LoaderCircle } from "lucide-react";

export function MyTripsLoadingView() {
  return (
    <div className="my-trips-loading" role="status" aria-live="polite">
      <div className="my-trips-loading-banner">
        <LoaderCircle size={22} className="trip-spinner" aria-hidden="true" />
        <div>
          <strong>Loading your saved trips...</strong>
          <span>Gathering your itineraries from TripWise.</span>
        </div>
      </div>

      <div className="saved-trips-grid" aria-hidden="true">
        {Array.from({ length: 3 }, (_, index) => (
          <div className="saved-trip-skeleton" key={index} />
        ))}
      </div>
    </div>
  );
}

export default function MyTripsLoading() {
  return (
    <main className="my-trips-page">
      <section className="my-trips-container">
        <MyTripsLoadingView />
      </section>
    </main>
  );
}
