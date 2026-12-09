
"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Plane,
  MapPin,
  CalendarDays,
  Users,
  Wallet,
  Sparkles,
  ArrowRight,
  Compass,
  Clock3,
  Globe2,
  LoaderCircle,
  Menu,
  X,
} from "lucide-react";
import { useSession } from "next-auth/react";
import AccountNav from "./components/account-nav";
import TravelFlipbook from "./components/travel-flipbook";
import ThemeSwitcher from "./components/theme-switcher";
import TripResults, { type TripSaveFeedback } from "./components/trip-results";
import {
  tripGenerationRequestSchema,
  tripItinerarySchema,
  travelStyles,
  type TripItinerary,
} from "@/lib/trip-itinerary";

const PENDING_ITINERARY_STORAGE_KEY = "tripwise-pending-itinerary";
const pendingItineraryListeners = new Set<() => void>();
let pendingItineraryCache: TripItinerary | null | undefined;

function readPendingItineraryFromStorage(): TripItinerary | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_ITINERARY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = tripItinerarySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function getPendingItinerarySnapshot(): TripItinerary | null {
  if (pendingItineraryCache === undefined) {
    pendingItineraryCache = readPendingItineraryFromStorage();
  }
  return pendingItineraryCache;
}

function getPendingItineraryServerSnapshot(): TripItinerary | null {
  return null;
}

function subscribePendingItinerary(listener: () => void) {
  pendingItineraryListeners.add(listener);
  return () => {
    pendingItineraryListeners.delete(listener);
  };
}

function setPendingItineraryStore(value: TripItinerary | null) {
  pendingItineraryCache = value;
  try {
    if (value) {
      window.sessionStorage.setItem(
        PENDING_ITINERARY_STORAGE_KEY,
        JSON.stringify(value)
      );
    } else {
      window.sessionStorage.removeItem(PENDING_ITINERARY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  pendingItineraryListeners.forEach((listener) => listener());
}

const destinations = [
  {
    name: "Bali, Indonesia",
    country: "Indonesia",
    days: "5-7 days",
    price: "₹35,000",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=900",
    tag: "Tropical Paradise",
  },
  {
    name: "Manali, India",
    country: "Himachal Pradesh",
    days: "3-5 days",
    price: "₹12,000",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=900",
    tag: "Mountain Escape",
  },
  {
    name: "Goa, India",
    country: "India",
    days: "3-4 days",
    price: "₹15,000",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=900",
    tag: "Beach Getaway",
  },
];

export default function Home() {
  const { status: sessionStatus } = useSession();
  const [destination, setDestination] = useState("");
  const [budget, setBudget] = useState("20000");
  const [travelers, setTravelers] = useState("2");
  const [travelStyle, setTravelStyle] = useState("Adventure");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dietaryPreferences, setDietaryPreferences] = useState("");
  const [interests, setInterests] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loginPromptHref, setLoginPromptHref] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedTripId, setSavedTripId] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<TripSaveFeedback | null>(null);
  const [itinerary, setItinerary] = useState<TripItinerary | null>(null);
  const pendingItinerary = useSyncExternalStore(
    subscribePendingItinerary,
    getPendingItinerarySnapshot,
    getPendingItineraryServerSnapshot
  );
  const activeItinerary =
    itinerary ?? (sessionStatus === "authenticated" ? pendingItinerary : null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const saveLockRef = useRef(false);
  const [today, setToday] = useState("");

  useEffect(() => {
    if (activeItinerary) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [activeItinerary]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void generateItinerary();
  }

  async function generateItinerary() {
    setMessage("");
    setLoginPromptHref(null);
    if (sessionStatus !== "authenticated") {
      setMessage("Please log in before generating a trip.");
      setLoginPromptHref("/login?callbackUrl=%2F%23planner");
      return;
    }

    const request = tripGenerationRequestSchema.safeParse({
      destination,
      budget,
      travelers,
      travelStyle,
      startDate,
      endDate,
      dietaryPreferences,
      interests,
      specialRequests,
    });

    if (!request.success) {
      setMessage(
        request.error.issues[0]?.message ??
          "Please check your trip details and try again."
      );
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch("/api/trips/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request.data),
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
            : "Trip generation failed. Please try again.";
        setMessage(errorMessage);
        if (response.status === 401) {
          setLoginPromptHref("/login?callbackUrl=%2F%23planner");
        }
        return;
      }

      const itineraryResponse =
        typeof data === "object" && data !== null && "itinerary" in data
          ? tripItinerarySchema.safeParse(data.itinerary)
          : null;

      if (!itineraryResponse || !itineraryResponse.success) {
        setMessage(
          "The itinerary could not be verified. Please try generating it again."
        );
        return;
      }

      setItinerary(itineraryResponse.data);
      setPendingItineraryStore(null);
      setSavedTripId(null);
      setSaveFeedback(null);
    } catch {
      setMessage("Unable to reach the trip-planning service. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function saveTrip() {
    if (!activeItinerary || saveLockRef.current || isSaving || savedTripId) {
      return;
    }

    if (sessionStatus !== "authenticated") {
      setPendingItineraryStore(activeItinerary);
      setSaveFeedback({
        type: "error",
        message:
          "Please log in before saving this trip. We'll keep your itinerary ready when you return.",
        loginHref: "/login?callbackUrl=%2F%23planner",
      });
      return;
    }

    saveLockRef.current = true;
    setIsSaving(true);
    setSaveFeedback(null);

    try {
      const response = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destination: activeItinerary.tripOverview.destination,
          budget: activeItinerary.tripOverview.requestedBudget,
          currency: activeItinerary.tripOverview.currency,
          travelers: activeItinerary.tripOverview.travelers,
          travelStyle: activeItinerary.tripOverview.travelStyle,
          startDate: activeItinerary.tripOverview.startDate,
          endDate: activeItinerary.tripOverview.endDate,
          interests,
          dietaryPreferences,
          specialRequests,
          itinerary: activeItinerary,
        }),
      });

      const data: unknown = await response.json().catch(() => null);

      if (response.status === 401) {
        setPendingItineraryStore(activeItinerary);
        setSaveFeedback({
          type: "error",
          message:
            "Your session expired. Please log in to save this trip — your itinerary will stay preserved.",
          loginHref: "/login?callbackUrl=%2F%23planner",
        });
        return;
      }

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
            : "Could not save your trip. Please try again.";
        setSaveFeedback({
          type: "error",
          message: errorMessage,
        });
        return;
      }

      const createdId =
        typeof data === "object" &&
        data !== null &&
        "trip" in data &&
        typeof data.trip === "object" &&
        data.trip !== null &&
        "id" in data.trip &&
        typeof data.trip.id === "string"
          ? data.trip.id
          : null;

      if (!createdId) {
        setSaveFeedback({
          type: "error",
          message: "Trip could not be confirmed as saved. Please check My Trips.",
        });
        return;
      }

      setItinerary(activeItinerary);
      setPendingItineraryStore(null);
      setSavedTripId(createdId);
      setSaveFeedback({
        type: "success",
        message: "Trip saved to your My Trips history.",
      });
    } catch {
      setSaveFeedback({
        type: "error",
        message: "Unable to reach the server to save your trip. Please try again.",
      });
    } finally {
      saveLockRef.current = false;
      setIsSaving(false);
    }
  }

  return (
    <main>
      {/* NAVBAR */}
      <header className="navbar">
        <Link href="/" className="brand">
          <span className="brand-icon">
            <Plane size={23} />
          </span>
          <span>
            Trip<span className="brand-highlight">Wise</span>
          </span>
        </Link>

        <nav
          className={menuOpen ? "nav-links mobile-open" : "nav-links"}
          aria-label="Main navigation"
          id="main-navigation"
        >
          <a href="#home" onClick={() => setMenuOpen(false)}>
            Home
          </a>
          <a href="#field-notes" onClick={() => setMenuOpen(false)}>
            Field notes
          </a>
          <a href="#destinations" onClick={() => setMenuOpen(false)}>
            Destinations
          </a>
          <a href="#features" onClick={() => setMenuOpen(false)}>
            Our approach
          </a>
          <AccountNav onNavigate={() => setMenuOpen(false)} />
        </nav>

        <ThemeSwitcher />

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero-glow glow-one" />
        <div className="hero-glow glow-two" />

        <div className="hero-content">
          <div className="hero-badge">
            <Sparkles size={15} />
            A MORE THOUGHTFUL WAY TO TRAVEL
          </div>

          <h1>
            Make room for
            <br />
            <span>somewhere new.</span>
          </h1>

          <p className="hero-description">
            A slower morning. A road you have never taken. A trip that feels
            like yours from the very first idea.
          </p>

          <div className="hero-buttons">
            <a href="#planner" className="primary-button">
              Begin your journey <ArrowRight size={18} />
            </a>
            <a href="#destinations" className="secondary-button">
              Find a little inspiration
            </a>
          </div>

          <div className="hero-trust">
            <div className="trust-item">
              <Globe2 size={17} /> Made for your pace
            </div>
            <div className="trust-item">
              <Wallet size={17} /> Thoughtful budgets
            </div>
            <div className="trust-item">
              <Sparkles size={17} /> A little help from AI
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-image">
            <div className="visual-overlay" />
            <div className="image-caption">
              <span className="image-location">
                <MapPin size={15} /> YOUR NEXT CHAPTER
              </span>
              <h2>Take the scenic route.</h2>
            </div>
          </div>

          <div className="floating-card floating-top">
            <span className="floating-icon lavender">
              <Sparkles size={19} />
            </span>
            <div>
              <strong>A plan that feels personal</strong>
              <small>Thoughtfully put together</small>
            </div>
          </div>

          <div className="floating-card floating-bottom">
            <span className="floating-icon sage">
              <Wallet size={19} />
            </span>
            <div>
              <strong>Room for what matters</strong>
              <small>Built around your budget</small>
            </div>
          </div>

          <div className="floating-card floating-note">
            <span className="floating-icon terracotta">
              <Compass size={18} />
            </span>
            <div>
              <small>A NOTE TO YOURSELF</small>
              <strong>Leave room to wander</strong>
            </div>
          </div>
        </div>
      </section>

      <TravelFlipbook />

      {/* TRIP PLANNER */}
      <section className="planner-section" id="planner">
        <div className="section-heading">
          <span className="eyebrow">A PLAN THAT FEELS LIKE YOURS</span>
          <h2>Where is on your mind?</h2>
          <p>
            Share a few details. We&apos;ll help you shape the days around them.
          </p>
        </div>

        <form className="planner-card" onSubmit={handleSubmit}>
          <div className="planner-grid">
            <div className="form-field destination-field">
              <label htmlFor="trip-destination"><MapPin size={17} /> Destination</label>
              <input
                id="trip-destination"
                type="text"
                placeholder="e.g. Goa, Bali, Manali"
                value={destination}
                maxLength={100}
                required
                onChange={(e) => {
                  setDestination(e.target.value);
                  setMessage("");
                }}
              />
            </div>

            <div className="form-field">
              <label htmlFor="trip-budget"><Wallet size={17} /> Total group budget (INR)</label>
              <input
                id="trip-budget"
                type="number"
                min="1"
                max="100000000"
                placeholder="20000"
                value={budget}
                required
                onChange={(e) => {
                  setBudget(e.target.value);
                  setMessage("");
                }}
              />
              <small className="field-hint">For everyone travelling, not per person.</small>
            </div>

            <div className="form-field">
              <label htmlFor="trip-travelers"><Users size={17} /> Travelers</label>
              <select
                id="trip-travelers"
                value={travelers}
                onChange={(e) => {
                  setTravelers(e.target.value);
                  setMessage("");
                }}
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map(
                  (count) => (
                    <option value={count} key={count}>
                      {count} {count === 1 ? "Person" : "People"}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="trip-style"><Compass size={17} /> Travel style</label>
              <select
                id="trip-style"
                value={travelStyle}
                onChange={(e) => {
                  setTravelStyle(e.target.value);
                  setMessage("");
                }}
              >
                {travelStyles.map((style) => (
                  <option key={style}>{style}</option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="trip-start-date"><CalendarDays size={17} /> Start date</label>
              <input
                id="trip-start-date"
                type="date"
                min={today || undefined}
                value={startDate}
                required
                onFocus={() => {
                  setToday((current) => current || new Date().toISOString().slice(0, 10));
                }}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setMessage("");
                }}
              />
            </div>

            <div className="form-field">
              <label htmlFor="trip-end-date"><CalendarDays size={17} /> End date</label>
              <input
                id="trip-end-date"
                type="date"
                min={startDate || today || undefined}
                value={endDate}
                required
                onFocus={() => {
                  setToday((current) => current || new Date().toISOString().slice(0, 10));
                }}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setMessage("");
                }}
              />
            </div>
          </div>

          <details className="planner-preferences">
            <summary>Make it more personal <span>Optional preferences</span></summary>
            <div className="planner-preferences-grid">
              <div className="form-field">
                <label htmlFor="trip-dietary">Dietary preferences</label>
                <input
                  id="trip-dietary"
                  type="text"
                  maxLength={300}
                  placeholder="e.g. vegetarian, vegan, allergies"
                  value={dietaryPreferences}
                  onChange={(event) => {
                    setDietaryPreferences(event.target.value);
                    setMessage("");
                  }}
                />
              </div>
              <div className="form-field">
                <label htmlFor="trip-interests">Interests</label>
                <input
                  id="trip-interests"
                  type="text"
                  maxLength={500}
                  placeholder="e.g. beaches, museums, local food"
                  value={interests}
                  onChange={(event) => {
                    setInterests(event.target.value);
                    setMessage("");
                  }}
                />
              </div>
              <div className="form-field planner-special-requests">
                <label htmlFor="trip-special-requests">Special requests</label>
                <textarea
                  id="trip-special-requests"
                  rows={3}
                  maxLength={500}
                  placeholder="Anything else to keep in mind?"
                  value={specialRequests}
                  onChange={(event) => {
                    setSpecialRequests(event.target.value);
                    setMessage("");
                  }}
                />
              </div>
            </div>
          </details>

          <button type="submit" className="generate-button" disabled={isGenerating}>
            {isGenerating ? (
              <LoaderCircle className="trip-spinner" size={19} aria-hidden="true" />
            ) : (
              <Sparkles size={19} aria-hidden="true" />
            )}
            {isGenerating ? "Planning your trip..." : "Generate my itinerary"}
            {!isGenerating && <ArrowRight size={18} aria-hidden="true" />}
          </button>

          {message && (
            <p className="form-message form-message-error" role="alert">
              {message}{" "}
              {loginPromptHref && (
                <Link href={loginPromptHref} className="form-message-link">
                  Log in
                </Link>
              )}
            </p>
          )}
        </form>

        <div ref={resultsRef} className="trip-results-anchor">
          {isGenerating && (
            <div className="trip-loading-state" role="status" aria-live="polite">
              <LoaderCircle className="trip-spinner" size={24} aria-hidden="true" />
              <div>
                <strong>Gathering ideas for your journey...</strong>
                <span>Building a day-by-day plan around your dates and budget.</span>
              </div>
            </div>
          )}
          {activeItinerary ? (
            <TripResults
              itinerary={activeItinerary}
              isRegenerating={isGenerating}
              onRegenerate={() => void generateItinerary()}
              isSaving={isSaving}
              savedTripId={savedTripId}
              onSave={() => void saveTrip()}
              saveFeedback={saveFeedback}
            />
          ) : !isGenerating ? (
            <div className="trip-empty-state">
              <span><Compass size={22} aria-hidden="true" /></span>
              <strong>Your itinerary will take shape here</strong>
              <p>
                Add your destination, dates, and budget. TripWise will create a
                thoughtful plan for each day.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      {/* DESTINATIONS */}
      <section className="destinations-section" id="destinations">
        <div className="section-heading">
          <span className="eyebrow">PLACES TO DREAM ABOUT</span>
          <h2>A few lovely places to begin</h2>
          <p>Each one has its own rhythm. Which one feels like yours?</p>
        </div>

        <div className="destination-grid">
          {destinations.map((place) => (
            <article className="destination-card" key={place.name}>
              <div className="destination-image">
                <Image
                  src={place.image}
                  alt={`${place.name} landscape`}
                  fill
                  sizes="(max-width: 650px) 90vw, (max-width: 1000px) 30vw, 350px"
                />
                <span className="destination-tag">{place.tag}</span>
              </div>

              <div className="destination-info">
                <div>
                  <h3>{place.name}</h3>
                  <p><MapPin size={14} /> {place.country}</p>
                </div>
                <div className="destination-details">
                  <span><Clock3 size={14} /> {place.days}</span>
                  <span>From {place.price}</span>
                </div>
                <a
                  href="#planner"
                  onClick={() => setDestination(place.name)}
                  className="destination-link"
                >
                  Plan this trip <ArrowRight size={16} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="features-section" id="features">
        <div className="section-heading">
          <span className="eyebrow">LESS NOISE, MORE WONDER</span>
          <h2>Good trips start with a little breathing room.</h2>
          <p>Helpful details, gathered in one place. The rest is yours to discover.</p>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <span className="feature-icon"><Sparkles /></span>
            <h3>A plan shaped around you</h3>
            <p>Start with your interests and budget, then make the journey your own.</p>
          </div>

          <div className="feature-card">
            <span className="feature-icon"><MapPin /></span>
            <h3>Room to explore</h3>
            <p>Find thoughtful suggestions for the places, food, and moments along the way.</p>
          </div>

          <div className="feature-card">
            <span className="feature-icon"><Wallet /></span>
            <h3>Spend with intention</h3>
            <p>Keep an eye on the details without losing sight of what makes a trip special.</p>
          </div>

          <div className="feature-card">
            <span className="feature-icon"><CalendarDays /></span>
            <h3>Days with a gentle rhythm</h3>
            <p>Bring ideas together into a flexible itinerary, with space for the unexpected.</p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <Link href="/" className="brand">
          <span className="brand-icon"><Plane size={21} /></span>
          <span>
            Trip<span className="brand-highlight">Wise</span>
          </span>
        </Link>

        <p>Find your pace. Follow your curiosity.</p>
        <span className="copyright">TripWise. Built for explorers.</span>
      </footer>
    </main>
  );
}
