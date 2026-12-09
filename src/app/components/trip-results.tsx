import Link from "next/link";
import {
  ArrowUpRight,
  BookmarkCheck,
  BookmarkPlus,
  CalendarDays,
  Clock3,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { formatCurrency, formatDuration } from "@/lib/formatters";
import type { TripItinerary } from "@/lib/trip-itinerary";

export type TripSaveFeedback = {
  type: "success" | "error";
  message: string;
  loginHref?: string;
};

type TripResultsProps = {
  itinerary: TripItinerary;
  isRegenerating?: boolean;
  onRegenerate?: () => void;
  isSaving?: boolean;
  savedTripId?: string | null;
  onSave?: () => void;
  saveFeedback?: TripSaveFeedback | null;
  eyebrowLabel?: string;
};

const budgetLabels: Record<
  TripItinerary["tripOverview"]["budgetAssessment"],
  string
> = {
  within_budget: "Within budget",
  tight_budget: "Tight budget",
  over_budget: "Over budget",
};

export default function TripResults({
  itinerary,
  isRegenerating = false,
  onRegenerate,
  isSaving = false,
  savedTripId = null,
  onSave,
  saveFeedback = null,
  eyebrowLabel = "YOUR JOURNEY, SHAPED",
}: TripResultsProps) {
  const isSaved = Boolean(savedTripId);
  const { tripOverview, budgetBreakdown, days, travelRecommendations } =
    itinerary;
  const budgetCategories = [
    ["Accommodation", budgetBreakdown.accommodation],
    ["Food", budgetBreakdown.food],
    ["Transportation", budgetBreakdown.transportation],
    ["Attractions & activities", budgetBreakdown.activities],
    ["Shopping", budgetBreakdown.shopping],
    ["Other expenses", budgetBreakdown.other],
  ] as const;
  const recommendationGroups = [
    ["Famous attractions", travelRecommendations.famousAttractions],
    ["Local experiences", travelRecommendations.localExperiences],
    ["Food to try", travelRecommendations.foodRecommendations],
    ["Cultural experiences", travelRecommendations.culturalExperiences],
    ["Budget-saving ideas", travelRecommendations.budgetSavingTips],
    ["Safety & practical tips", travelRecommendations.safetyTips],
  ] as const;

  return (
    <section
      className="trip-results"
      aria-labelledby="trip-results-title"
    >
      <div className="trip-results-header">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} aria-hidden="true" /> {eyebrowLabel}
          </span>
          <h2 id="trip-results-title">{tripOverview.destination}, your way</h2>
          <p>{tripOverview.description}</p>
        </div>

        {(onSave || onRegenerate) && (
          <div className="trip-results-actions">
            {onSave && (
              <button
                type="button"
                className={
                  isSaved ? "trip-save-button is-saved" : "trip-save-button"
                }
                onClick={onSave}
                disabled={isSaving || isSaved || isRegenerating}
              >
                {isSaving ? (
                  <LoaderCircle
                    size={16}
                    className="trip-spinner"
                    aria-hidden="true"
                  />
                ) : isSaved ? (
                  <BookmarkCheck size={16} aria-hidden="true" />
                ) : (
                  <BookmarkPlus size={16} aria-hidden="true" />
                )}
                {isSaving
                  ? "Saving..."
                  : isSaved
                    ? "Saved"
                    : "Save Trip"}
              </button>
            )}

            {onRegenerate && (
              <button
                type="button"
                className="trip-regenerate-button"
                onClick={onRegenerate}
                disabled={isRegenerating || isSaving}
              >
                <RefreshCw
                  size={16}
                  className={isRegenerating ? "trip-spinner" : undefined}
                  aria-hidden="true"
                />
                {isRegenerating ? "Creating..." : "Regenerate"}
              </button>
            )}
          </div>
        )}
      </div>

      {saveFeedback && (
        <div
          className={`trip-save-banner ${
            saveFeedback.type === "success" ? "is-success" : "is-error"
          }`}
          role={saveFeedback.type === "error" ? "alert" : "status"}
        >
          <span>{saveFeedback.message}</span>
          <div className="trip-save-banner-links">
            {saveFeedback.type === "success" && savedTripId && (
              <>
                <Link href={`/my-trips/${savedTripId}`}>View trip details</Link>
                <Link href="/my-trips">My Trips</Link>
              </>
            )}
            {saveFeedback.loginHref && (
              <Link href={saveFeedback.loginHref}>Log in to save</Link>
            )}
          </div>
        </div>
      )}

      <div className="trip-overview-grid">
        <div className="trip-overview-item">
          <CalendarDays size={18} aria-hidden="true" />
          <span>Travel dates</span>
          <strong>
            {tripOverview.startDate} – {tripOverview.endDate}
          </strong>
          <small>{tripOverview.duration} days</small>
        </div>
        <div className="trip-overview-item">
          <Users size={18} aria-hidden="true" />
          <span>Travelers</span>
          <strong>{tripOverview.travelers}</strong>
          <small>{tripOverview.travelStyle} style</small>
        </div>
        <div className="trip-overview-item trip-budget-total">
          <Wallet size={18} aria-hidden="true" />
          <span>Estimated group total</span>
          <strong>{formatCurrency(tripOverview.totalEstimatedBudget)}</strong>
          <small>
            Your budget: {formatCurrency(tripOverview.requestedBudget)}
          </small>
        </div>
        <div className="trip-overview-item">
          <MapPin size={18} aria-hidden="true" />
          <span>Budget check</span>
          <strong
            className={`trip-budget-status status-${tripOverview.budgetAssessment}`}
          >
            {budgetLabels[tripOverview.budgetAssessment]}
          </strong>
          <small>{tripOverview.budgetExplanation}</small>
        </div>
      </div>

      <section className="trip-budget-card" aria-labelledby="trip-budget-title">
        <div className="trip-subsection-heading">
          <div>
            <span className="eyebrow">A THOUGHTFUL ESTIMATE</span>
            <h3 id="trip-budget-title">Budget breakdown</h3>
          </div>
          <strong>{formatCurrency(budgetBreakdown.total)}</strong>
        </div>
        <ul className="trip-budget-list">
          {budgetCategories.map(([label, amount]) => (
            <li key={label}>
              <span>{label}</span>
              <strong>{formatCurrency(amount)}</strong>
            </li>
          ))}
          <li className="trip-budget-list-total">
            <span>Estimated total</span>
            <strong>{formatCurrency(budgetBreakdown.total)}</strong>
          </li>
        </ul>
      </section>

      <div className="trip-days-heading">
        <div>
          <span className="eyebrow">MAKE THE MOST OF EACH DAY</span>
          <h3>Day-by-day itinerary</h3>
        </div>
        <span>{days.length} days</span>
      </div>

      <div className="trip-days-list">
        {days.map((day, index) => (
          <details
            className="trip-day"
            key={`${day.dayNumber}-${day.date}`}
            open={index === 0}
          >
            <summary>
              <span className="trip-day-number">
                DAY {String(day.dayNumber).padStart(2, "0")}
              </span>
              <span className="trip-day-title">
                <strong>{day.title}</strong>
                <small>{day.date}</small>
              </span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </summary>

            <div className="trip-day-content">
              {(
                [
                  ["Morning", day.morning],
                  ["Afternoon", day.afternoon],
                  ["Evening", day.evening],
                ] as const
              ).map(([period, activities]) => (
                <section className="trip-period" key={period}>
                  <h4>{period}</h4>
                  <div className="trip-activity-list">
                    {activities.map((activity, activityIndex) => (
                      <article
                        className="trip-activity"
                        key={`${period}-${activityIndex}-${activity.title}`}
                      >
                        <div className="trip-activity-heading">
                          <span>
                            <Clock3 size={14} aria-hidden="true" />
                            {activity.time}
                          </span>
                          <span>{formatDuration(activity.estimatedMinutes)}</span>
                        </div>
                        <h5>{activity.title}</h5>
                        <p>{activity.description}</p>
                        <div className="trip-activity-meta">
                          <span>
                            <MapPin size={14} aria-hidden="true" />
                            {activity.attractions.join(", ")}
                          </span>
                          <span>
                            <Wallet size={14} aria-hidden="true" />
                            {formatCurrency(activity.estimatedCost)} estimated
                          </span>
                        </div>
                        <p className="trip-transport-tip">
                          <strong>Getting around:</strong> {activity.transportation}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              ))}

              <section className="trip-period">
                <h4>Food to explore</h4>
                <ul className="trip-suggestion-list">
                  {day.restaurants.map((restaurant) => (
                    <li key={`${restaurant.name}-${restaurant.cuisine}`}>
                      <strong>{restaurant.name}</strong>
                      <span>{restaurant.cuisine}</span>
                      <p>{restaurant.suggestion}</p>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="trip-period">
                <h4>Practical notes</h4>
                <ul className="trip-tip-list">
                  {day.travelTips.map((tip, tipIndex) => (
                    <li key={`${day.dayNumber}-tip-${tipIndex}`}>{tip}</li>
                  ))}
                </ul>
              </section>
            </div>
          </details>
        ))}
      </div>

      <section className="trip-recommendations">
        <div className="trip-subsection-heading">
          <div>
            <span className="eyebrow">A FEW MORE GOOD IDEAS</span>
            <h3>Travel recommendations</h3>
          </div>
        </div>
        <div className="trip-recommendation-grid">
          {recommendationGroups.map(([title, recommendations]) => (
            <article className="trip-recommendation-card" key={title}>
              <h4>{title}</h4>
              <ul>
                {recommendations.map((recommendation, index) => (
                  <li key={`${title}-${index}`}>{recommendation}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <p className="trip-disclaimer">
        AI-generated suggestions only. Prices, opening hours, addresses, local
        conditions, and availability can change; verify details before you travel
        or book.
      </p>
    </section>
  );
}
