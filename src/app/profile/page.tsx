import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Compass,
  MapPin,
  UserRound,
} from "lucide-react";
import { getAuthenticatedUser } from "@/lib/auth-user";
import { formatCurrency, formatIsoDate } from "@/lib/formatters";
import { getUserTripStats } from "@/lib/trips";
import ProfileEditor from "../components/profile-editor";
import ThemeSwitcher from "../components/theme-switcher";

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="account-page">
          <p className="account-loading">Loading your profile...</p>
        </main>
      }
    >
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login?callbackUrl=/profile");
  }

  const stats = await getUserTripStats(user._id);

  const name = user.name;
  const initials = (
    user.name.charAt(0) ||
    user.email.charAt(0) ||
    "T"
  ).toUpperCase();

  return (
    <main className="account-page">
      <article className="account-card profile-card">
        <div className="account-topbar">
          <Link href="/" className="account-home-link">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to TripWise
          </Link>
          <div className="account-topbar-actions">
            <Link href="/my-trips" className="account-trips-link">
              My Trips
            </Link>
            <ThemeSwitcher />
          </div>
        </div>

        <div className="account-brand-mark">
          <UserRound size={21} aria-hidden="true" />
        </div>
        <p className="account-eyebrow">YOUR ACCOUNT</p>
        <h1>Your profile</h1>
        <p>
          Manage your TripWise details, trip milestones, and saved journeys.
        </p>

        <div className="profile-identity">
          <div className="account-avatar profile-avatar">
            {user.image ? (
              <Image
                src={user.image}
                alt={`${name}'s profile`}
                width={80}
                height={80}
                unoptimized
              />
            ) : (
              initials
            )}
          </div>
          <div className="profile-identity-meta">
            <h2>{name}</h2>
            <p>{user.email || "Email not available"}</p>
          </div>
        </div>

        <ProfileEditor initialName={name} />

        <div
          className="profile-stats-grid"
          aria-label="Trip statistics summary"
        >
          <div className="profile-stat-card">
            <span>Total saved</span>
            <strong>{stats.totalTrips}</strong>
          </div>
          <div className="profile-stat-card">
            <span>Upcoming</span>
            <strong>{stats.upcomingTrips}</strong>
          </div>
          <div className="profile-stat-card">
            <span>Ongoing</span>
            <strong>{stats.ongoingTrips}</strong>
          </div>
          <div className="profile-stat-card">
            <span>Completed</span>
            <strong>{stats.completedTrips}</strong>
          </div>
        </div>

        <dl className="profile-details">
          <div>
            <dt>Name</dt>
            <dd>{name}</dd>
          </div>
          <div>
            <dt>Email address</dt>
            <dd>{user.email || "Not available"}</dd>
          </div>
          <div>
            <dt>Account</dt>
            <dd>
              <Compass size={15} aria-hidden="true" />
              TripWise
            </dd>
          </div>
        </dl>

        {stats.recentDestinations.length > 0 && (
          <section
            className="profile-destinations"
            aria-labelledby="profile-destinations-heading"
          >
            <h2 id="profile-destinations-heading">Recent destinations</h2>
            <div className="profile-destination-chips">
              {stats.recentDestinations.map((place) => (
                <Link
                  key={place}
                  href={`/my-trips?search=${encodeURIComponent(place)}`}
                  className="profile-destination-chip"
                >
                  <MapPin size={13} aria-hidden="true" />
                  <span>{place}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section
          className="profile-recent-trips"
          aria-labelledby="profile-recent-trips-heading"
        >
          <div className="profile-recent-header">
            <div>
              <p className="account-eyebrow">TRAVEL HISTORY</p>
              <h2 id="profile-recent-trips-heading">Recent trips</h2>
            </div>
            <Link href="/my-trips" className="profile-history-link">
              View all trip history
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {stats.recentTrips.length === 0 ? (
            <div className="profile-recent-empty">
              <p>You haven&apos;t saved any itineraries yet.</p>
              <Link href="/#planner" className="primary-button">
                Plan Your First Trip
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="profile-recent-list">
              {stats.recentTrips.map((trip) => (
                <li key={trip.id}>
                  <Link
                    href={`/my-trips/${trip.id}`}
                    className="profile-recent-item"
                  >
                    <div className="profile-recent-main">
                      <strong>
                        <MapPin size={14} aria-hidden="true" />
                        {trip.destination}
                      </strong>
                      <span>
                        <CalendarDays size={13} aria-hidden="true" />
                        {formatIsoDate(trip.startDate)} –{" "}
                        {formatIsoDate(trip.endDate)}
                      </span>
                    </div>
                    <div className="profile-recent-meta">
                      <span>{trip.travelStyle}</span>
                      <strong>{formatCurrency(trip.budget)}</strong>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </article>
    </main>
  );
}
