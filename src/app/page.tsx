
"use client";

import { useState,useEffect, type FormEvent } from "react";
import {
  Plane,
  MapPin,
  CalendarDays,
  Users,
  Wallet,
  Sparkles,
  ArrowRight,
  Compass,
  Mountain,
  Waves,
  Camera,
  Clock3,
  Globe2,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";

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
  const [currentYear, setCurrentYear] = useState<number | null>(null);

useEffect(() => {
  setCurrentYear(new Date().getFullYear());
}, []);
  const [destination, setDestination] = useState("");
  const [budget, setBudget] = useState("20000");
  const [travelers, setTravelers] = useState("2");
  const [travelStyle, setTravelStyle] = useState("Adventure");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!destination.trim()) {
      setMessage("Please enter your destination.");
      return;
    }

    if (Number(budget) <= 0 || Number(travelers) <= 0) {
      setMessage("Please enter a valid budget and traveler count.");
      return;
    }

    if (startDate && endDate && endDate < startDate) {
      setMessage("Return date must be after the departure date.");
      return;
    }

    setMessage(
      `Your ${destination} trip request is ready! AI generation will be added in a later phase.`
    );
  }

  return (
    <main>
      {/* NAVBAR */}
      <header className="navbar">
        <a href="/" className="brand">
          <span className="brand-icon">
            <Plane size={23} />
          </span>
          <span>Trip<span className="brand-highlight">Wise</span></span>
        </a>

        <nav className={menuOpen ? "nav-links mobile-open" : "nav-links"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#destinations" onClick={() => setMenuOpen(false)}>Destinations</a>
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
        </nav>

        <div className="nav-actions">
          <a href="/login" className="login-link">Log in</a>
          <a href="/register" className="nav-button">
            Get Started <ArrowRight size={16} />
          </a>
        </div>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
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
            YOUR PERSONAL AI TRAVEL COMPANION
          </div>

          <h1>
            Your next adventure,
            <br />
            <span>planned by AI.</span>
          </h1>

          <p className="hero-description">
            Tell us where you want to go and your budget.
            We will help you create a personalized journey
            filled with unforgettable experiences.
          </p>

          <div className="hero-buttons">
            <a href="#planner" className="primary-button">
              Plan My Trip <ArrowRight size={18} />
            </a>
            <a href="#destinations" className="secondary-button">
              Explore Destinations
            </a>
          </div>

          <div className="hero-trust">
            <div className="trust-item">
              <Globe2 size={17} /> Explore anywhere
            </div>
            <div className="trust-item">
              <Wallet size={17} /> Budget friendly
            </div>
            <div className="trust-item">
              <Sparkles size={17} /> AI powered
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-image">
            <div className="visual-overlay" />
            <div className="image-caption">
              <span className="image-location">
                <MapPin size={15} /> Discover the world
              </span>
              <h2>Adventure is calling.</h2>
            </div>
          </div>

          <div className="floating-card floating-top">
            <span className="floating-icon purple">
              <Sparkles size={19} />
            </span>
            <div>
              <strong>Smart Planning</strong>
              <small>Powered by AI</small>
            </div>
          </div>

          <div className="floating-card floating-bottom">
            <span className="floating-icon green">
              <Wallet size={19} />
            </span>
            <div>
              <strong>Stay on budget</strong>
              <small>Your money, your journey</small>
            </div>
          </div>
        </div>
      </section>

      {/* TRIP PLANNER */}
      <section className="planner-section" id="planner">
        <div className="section-heading">
          <span className="eyebrow">START YOUR JOURNEY</span>
          <h2>Where do you want to go?</h2>
          <p>Customize your trip and let your adventure begin.</p>
        </div>

        <form className="planner-card" onSubmit={handleSubmit}>
          <div className="planner-grid">
            <div className="form-field destination-field">
              <label><MapPin size={17} /> Destination</label>
              <input
                type="text"
                placeholder="e.g. Goa, Bali, Manali"
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  setMessage("");
                }}
              />
            </div>

            <div className="form-field">
              <label><Wallet size={17} /> Total Budget (INR)</label>
              <input
                type="number"
                min="1"
                placeholder="20000"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label><Users size={17} /> Travelers</label>
              <select
                value={travelers}
                onChange={(e) => setTravelers(e.target.value)}
              >
                <option value="1">1 Person</option>
                <option value="2">2 People</option>
                <option value="3">3 People</option>
                <option value="4">4 People</option>
                <option value="5">5 People</option>
                <option value="6">6+ People</option>
              </select>
            </div>

            <div className="form-field">
              <label><Compass size={17} /> Travel Style</label>
              <select
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value)}
              >
                <option>Adventure</option>
                <option>Relaxation</option>
                <option>Luxury</option>
                <option>Budget</option>
                <option>Family</option>
                <option>Romantic</option>
                <option>Culture & History</option>
              </select>
            </div>

            <div className="form-field">
              <label><CalendarDays size={17} /> Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label><CalendarDays size={17} /> End Date</label>
              <input
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="generate-button">
            <Sparkles size={19} />
            Create My Trip
            <ArrowRight size={18} />
          </button>

          {message && (
            <p className="form-message" role="status">{message}</p>
          )}
        </form>
      </section>

      {/* DESTINATIONS */}
      <section className="destinations-section" id="destinations">
        <div className="section-heading">
          <span className="eyebrow">GET INSPIRED</span>
          <h2>Popular destinations</h2>
          <p>Find inspiration for your next unforgettable journey.</p>
        </div>

        <div className="destination-grid">
          {destinations.map((place) => (
            <article className="destination-card" key={place.name}>
              <div className="destination-image">
                <img src={place.image} alt={place.name} />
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
          <span className="eyebrow">WHY TRIPWISE?</span>
          <h2>Travel planning, simplified.</h2>
          <p>Everything you need to organize your next adventure.</p>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <span className="feature-icon"><Sparkles /></span>
            <h3>AI Trip Planner</h3>
            <p>Get personalized day-by-day itineraries based on your interests and budget.</p>
          </div>

          <div className="feature-card">
            <span className="feature-icon"><MapPin /></span>
            <h3>Explore Places</h3>
            <p>Discover attractions, restaurants and exciting destinations on a map.</p>
          </div>

          <div className="feature-card">
            <span className="feature-icon"><Wallet /></span>
            <h3>Budget Management</h3>
            <p>Organize your estimated travel expenses and keep track of your budget.</p>
          </div>

          <div className="feature-card">
            <span className="feature-icon"><CalendarDays /></span>
            <h3>Day-wise Itinerary</h3>
            <p>Organize activities and experiences into a simple daily travel schedule.</p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <a href="/" className="brand">
          <span className="brand-icon"><Plane size={21} /></span>
          <span>Trip<span className="brand-highlight">Wise</span></span>
        </a>

        <p>Explore more. Worry less. Travel better.</p>
        <span className="copyright">
          © {currentYear ?? "2026"} TripWise. Built for explorers.
        </span>
      </footer>
    </main>
  );
}
