"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Compass,
  MapPin,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { formatCurrency, formatIsoDate } from "@/lib/formatters";
import type {
  SavedTripSummary,
  TripItinerary,
  TripTimeStatus,
} from "@/lib/trip-itinerary";
import DeleteConfirmDialog from "./delete-confirm-dialog";

const budgetAssessmentLabels: Record<
  TripItinerary["tripOverview"]["budgetAssessment"],
  string
> = {
  within_budget: "Within budget",
  tight_budget: "Tight budget",
  over_budget: "Over budget",
};

const statusLabels: Record<TripTimeStatus, string> = {
  upcoming: "Upcoming",
  ongoing: "Ongoing",
  completed: "Completed",
};

type StatusFilter = "all" | TripTimeStatus;
type SortOrder = "newest" | "oldest" | "startDate";

export default function MyTripsClient({
  initialTrips,
  initialSearch = "",
}: {
  initialTrips: SavedTripSummary[];
  initialSearch?: string;
}) {
  const router = useRouter();
  const [trips, setTrips] = useState<SavedTripSummary[]>(initialTrips);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [tripToDelete, setTripToDelete] = useState<SavedTripSummary | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const statusCounts = useMemo(() => {
    const counts = { all: trips.length, upcoming: 0, ongoing: 0, completed: 0 };
    for (const trip of trips) {
      counts[trip.timeStatus] += 1;
    }
    return counts;
  }, [trips]);

  const filteredTrips = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    const filtered = trips.filter((trip) => {
      if (statusFilter !== "all" && trip.timeStatus !== statusFilter) {
        return false;
      }
      if (!normalizedSearch) return true;
      return (
        trip.destination.toLowerCase().includes(normalizedSearch) ||
        trip.country.toLowerCase().includes(normalizedSearch) ||
        trip.travelStyle.toLowerCase().includes(normalizedSearch)
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortOrder === "oldest") {
        return a.createdAt.localeCompare(b.createdAt);
      }
      if (sortOrder === "startDate") {
        return a.startDate.localeCompare(b.startDate);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

    return sorted;
  }, [trips, searchQuery, statusFilter, sortOrder]);

  async function confirmDelete() {
    if (!tripToDelete || deletingId) return;

    const target = tripToDelete;
    setDeletingId(target.id);
    setFeedback(null);

    try {
      const response = await fetch(`/api/trips/${target.id}`, {
        method: "DELETE",
      });
      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const errorMessage =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "object" &&
          data.error !== null &&
          "message" in data.error &&
          typeof data.error.message === "string"
            ? data.error.message
            : "Failed to delete trip. Please try again.";
        setFeedback({ type: "error", message: errorMessage });
        setTripToDelete(null);
        return;
      }

      setTrips((current) => current.filter((item) => item.id !== target.id));
      setTripToDelete(null);
      setFeedback({
        type: "success",
        message: `Removed "${target.destination}" from your saved trips.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to reach the server to delete this trip.",
      });
      setTripToDelete(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="my-trips-content">
      {feedback && (
        <div
          className={`trip-save-banner ${
            feedback.type === "success" ? "is-success" : "is-error"
          }`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          <span>{feedback.message}</span>
        </div>
      )}

      {trips.length === 0 ? (
        <div className="my-trips-empty">
          <span className="my-trips-empty-icon" aria-hidden="true">
            <Compass size={26} />
          </span>
          <h2>No saved trips yet</h2>
          <p>
            Generate an itinerary with TripWise AI and click Save Trip to keep
            your plans organized right here.
          </p>
          <Link href="/#planner" className="primary-button my-trips-empty-cta">
            Plan Your First Trip
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <div className="my-trips-toolbar" role="search">
            <div className="my-trips-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                aria-label="Search trips by destination"
                placeholder="Search by destination or style..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="my-trips-search-clear"
                  aria-label="Clear destination search"
                  onClick={() => setSearchQuery("")}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="my-trips-controls">
              <div
                className="my-trips-filter-group"
                role="group"
                aria-label="Filter trips by schedule status"
              >
                {(
                  [
                    ["all", `All (${statusCounts.all})`],
                    ["upcoming", `Upcoming (${statusCounts.upcoming})`],
                    ["ongoing", `Ongoing (${statusCounts.ongoing})`],
                    ["completed", `Completed (${statusCounts.completed})`],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={
                      statusFilter === value
                        ? "my-trips-filter-btn is-active"
                        : "my-trips-filter-btn"
                    }
                    aria-pressed={statusFilter === value}
                    onClick={() => setStatusFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label className="my-trips-sort">
                <span>Sort</span>
                <select
                  aria-label="Sort saved trips"
                  value={sortOrder}
                  onChange={(event) =>
                    setSortOrder(event.target.value as SortOrder)
                  }
                >
                  <option value="newest">Newest saved</option>
                  <option value="oldest">Oldest saved</option>
                  <option value="startDate">Departure date</option>
                </select>
              </label>
            </div>
          </div>

          {filteredTrips.length === 0 ? (
            <div className="my-trips-empty">
              <span className="my-trips-empty-icon" aria-hidden="true">
                <Search size={24} />
              </span>
              <h2>No matching trips</h2>
              <p>
                No saved itineraries match your current destination search or
                status filter.
              </p>
              <button
                type="button"
                className="secondary-button my-trips-reset-btn"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="saved-trips-grid">
              {filteredTrips.map((trip) => (
                <article className="saved-trip-card" key={trip.id}>
                  <div className="saved-trip-card-top">
                    <div className="saved-trip-badges">
                      <span className="saved-trip-style">
                        {trip.travelStyle}
                      </span>
                      <span
                        className={`saved-trip-status status-pill-${trip.timeStatus}`}
                      >
                        {statusLabels[trip.timeStatus]}
                      </span>
                    </div>
                    <span
                      className={`saved-trip-budget-badge status-${trip.budgetAssessment}`}
                    >
                      {budgetAssessmentLabels[trip.budgetAssessment]}
                    </span>
                  </div>

                  <div className="saved-trip-card-heading">
                    <h2>
                      <MapPin size={18} aria-hidden="true" />
                      <span>{trip.destination}</span>
                    </h2>
                    <p>{trip.description}</p>
                  </div>

                  {trip.interests.length > 0 && (
                    <div className="saved-trip-tags">
                      {trip.interests.slice(0, 3).map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                  )}

                  <dl className="saved-trip-meta">
                    <div>
                      <dt>
                        <CalendarDays size={14} aria-hidden="true" /> Travel
                        dates
                      </dt>
                      <dd>
                        {formatIsoDate(trip.startDate)} –{" "}
                        {formatIsoDate(trip.endDate)} ({trip.duration} days)
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <Wallet size={14} aria-hidden="true" /> Budget
                      </dt>
                      <dd>{formatCurrency(trip.budget)}</dd>
                    </div>
                    <div>
                      <dt>
                        <Users size={14} aria-hidden="true" /> Travelers
                      </dt>
                      <dd>
                        {trip.travelers}{" "}
                        {trip.travelers === 1 ? "traveler" : "travelers"}
                      </dd>
                    </div>
                  </dl>

                  <p className="saved-trip-created">
                    Saved on {formatIsoDate(trip.createdAt)}
                  </p>

                  <div className="saved-trip-actions">
                    <Link
                      href={`/my-trips/${trip.id}`}
                      className="saved-trip-view-btn"
                    >
                      View itinerary
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      className="saved-trip-delete-btn"
                      onClick={() => setTripToDelete(trip)}
                      disabled={deletingId === trip.id}
                      aria-label={`Delete ${trip.destination} trip`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <DeleteConfirmDialog
        isOpen={tripToDelete !== null}
        destination={tripToDelete?.destination ?? ""}
        isDeleting={deletingId !== null}
        onCancel={() => setTripToDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
