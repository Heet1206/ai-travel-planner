"use client";

import {
  useRef,
  useState,
  type AnimationEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  MapPin,
  Sparkles,
} from "lucide-react";

const travelPages = [
  {
    place: "Lake Bled",
    country: "Slovenia",
    note: "A quiet morning, a little wooden boat, and mountains reflected in the water.",
    thought: "Let the morning arrive slowly.",
    image:
      "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1200&auto=format&fit=crop&q=85",
    alt: "A calm alpine lake surrounded by green mountains",
  },
  {
    place: "Kyoto",
    country: "Japan",
    note: "Lantern-lit lanes, temple gardens, and time to take the long way home.",
    thought: "Notice the beauty in small rituals.",
    image:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&auto=format&fit=crop&q=85",
    alt: "Traditional Japanese street with warm evening lights",
  },
  {
    place: "Bali",
    country: "Indonesia",
    note: "Slow afternoons between emerald rice terraces and the sea.",
    thought: "Leave a little room for wonder.",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&auto=format&fit=crop&q=85",
    alt: "Lush tropical landscape in Bali",
  },
  {
    place: "The Dolomites",
    country: "Italy",
    note: "Fresh mountain air, winding trails, and a view worth lingering over.",
    thought: "Take the path that asks you to pause.",
    image:
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&auto=format&fit=crop&q=85",
    alt: "Mountain peaks beneath a starry alpine sky",
  },
  {
    place: "Paris",
    country: "France",
    note: "Find a corner cafe, order something lovely, and watch the city go by.",
    thought: "Wander until the city feels familiar.",
    image:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&auto=format&fit=crop&q=85",
    alt: "Paris rooftops and the Eiffel Tower at sunset",
  },
  {
    place: "Santorini",
    country: "Greece",
    note: "Whitewashed paths, blue horizons, and one more golden-hour walk.",
    thought: "Stay for the light, not the schedule.",
    image:
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?w=1200&auto=format&fit=crop&q=85",
    alt: "White buildings overlooking the blue Aegean Sea",
  },
  {
    place: "Marrakech",
    country: "Morocco",
    note: "Follow the color through the souks and let the afternoon unfold.",
    thought: "Follow the color around the next corner.",
    image:
      "https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?w=1200&auto=format&fit=crop&q=85",
    alt: "Warm-toned architecture in Marrakech",
  },
  {
    place: "Banff",
    country: "Canada",
    note: "Glacial blue water, pine-scented air, and trails with no hurry.",
    thought: "Breathe in the quiet between peaks.",
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1200&auto=format&fit=crop&q=85",
    alt: "Turquoise alpine lake framed by mountains",
  },
  {
    place: "Machu Picchu",
    country: "Peru",
    note: "Take in the ancient stonework and the green mountains all around.",
    thought: "Some places remind us to look up.",
    image:
      "https://images.unsplash.com/photo-1526392060635-9d6019884377?w=1200&auto=format&fit=crop&q=85",
    alt: "Ancient stone terraces in the Andes",
  },
  {
    place: "Hanoi",
    country: "Vietnam",
    note: "Early coffee, bustling streets, and a city that rewards curiosity.",
    thought: "Take the long way; the view is part of it.",
    image:
      "https://images.unsplash.com/photo-1528127269322-539801943592?w=1200&auto=format&fit=crop&q=85",
    alt: "Scenic landscape in Vietnam",
  },
];

type TurnDirection = "next" | "previous";
type TravelPage = (typeof travelPages)[number];

export default function TravelFlipbook() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [turnDirection, setTurnDirection] = useState<TurnDirection>("next");
  const [isTurning, setIsTurning] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const previousIndex = (activeIndex - 1 + travelPages.length) % travelPages.length;
  const nextIndex = (activeIndex + 1) % travelPages.length;
  const pageOnBackIndex =
    turnDirection === "next" ? nextIndex : previousIndex;
  const pageOnBack =
    turnDirection === "next" ? travelPages[nextIndex] : travelPages[previousIndex];
  const isTurningNext = isTurning && turnDirection === "next";
  const isTurningPrevious = isTurning && turnDirection === "previous";
  const leftUnderPage = isTurningPrevious
    ? travelPages[previousIndex]
    : travelPages[activeIndex];

  function turnPage(direction: TurnDirection) {
    if (isTurning) return;

    setTurnDirection(direction);
    setIsTurning(true);
  }

  function startSwipe(event: ReactPointerEvent<HTMLDivElement>) {
    if (isTurning || !event.isPrimary || event.button !== 0) return;

    swipeStart.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function finishSwipe(event: ReactPointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;

    const horizontalDistance = event.clientX - start.x;
    const verticalDistance = event.clientY - start.y;
    if (
      Math.abs(horizontalDistance) < 48 ||
      Math.abs(horizontalDistance) < Math.abs(verticalDistance) * 1.2
    ) {
      return;
    }

    turnPage(horizontalDistance < 0 ? "next" : "previous");
  }

  function finishTurn(event: AnimationEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || !isTurning) return;

    setActiveIndex((index) =>
      (index + (turnDirection === "next" ? 1 : -1) + travelPages.length) %
      travelPages.length
    );
    setIsTurning(false);
  }

  return (
    <section className="flipbook-section" id="field-notes">
      <div className="flipbook-inner">
        <div className="flipbook-heading">
          <div>
            <span className="eyebrow">A LITTLE INSPIRATION</span>
            <h2>Somewhere, slowly.</h2>
            <p>Turn a page. Find a place that feels like you.</p>
          </div>
          <span className="flipbook-edition">
            <BookOpen size={16} aria-hidden="true" />
            THE TRAVEL JOURNAL
          </span>
        </div>

        <div className="flipbook-stage">
          <div
            className="flipbook-book"
            role="group"
            aria-label="Interactive travel journal"
            aria-describedby="flipbook-swipe-instructions"
            onPointerDown={startSwipe}
            onPointerUp={finishSwipe}
            onPointerCancel={() => {
              swipeStart.current = null;
            }}
          >
            <div
              className={`flipbook-left-page${isTurningPrevious ? " is-turning-previous" : ""}`}
            >
              <div className="flipbook-left-under" aria-hidden="true">
                <JournalNotePage
                  page={leftUnderPage}
                  pageNumber={
                    isTurningPrevious ? previousIndex + 1 : activeIndex + 1
                  }
                />
              </div>
              <div
                className={`flipbook-left-sheet${isTurningPrevious ? " is-turning-previous" : ""}`}
                onAnimationEnd={finishTurn}
              >
                <div className="flipbook-face flipbook-left-front">
                  <JournalNotePage
                    page={travelPages[activeIndex]}
                    pageNumber={activeIndex + 1}
                  />
                </div>
                <div
                  className="flipbook-face flipbook-left-back"
                  aria-hidden="true"
                >
                  <Image
                    src={pageOnBack.image}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes="(max-width: 650px) 45vw, 450px"
                    loading="lazy"
                  />
                  <div className="book-photo-caption">
                    <span className="book-photo-kicker">
                      POSTCARD NO. {pageOnBackIndex + 1}
                    </span>
                    <h3>{pageOnBack.place}</h3>
                    <span className="book-photo-place">
                      <MapPin size={14} aria-hidden="true" />
                      {pageOnBack.country}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div
              className={`flipbook-right-page${isTurningNext ? " is-turning-next" : ""}`}
            >
              <div
                className={`flipbook-sheet${isTurningNext ? " is-turning-next" : ""}`}
                onAnimationEnd={finishTurn}
              >
                <div className="flipbook-face flipbook-front">
                  <Image
                    src={travelPages[activeIndex].image}
                    alt={travelPages[activeIndex].alt}
                    fill
                    sizes="(max-width: 650px) 45vw, 450px"
                    loading="lazy"
                  />
                  <div className="book-photo-caption">
                    <span className="book-photo-kicker">POSTCARD NO. {activeIndex + 1}</span>
                    <h3>{travelPages[activeIndex].place}</h3>
                    <span className="book-photo-place">
                      <MapPin size={14} aria-hidden="true" />
                      {travelPages[activeIndex].country}
                    </span>
                  </div>
                </div>
                <div
                  className="flipbook-face flipbook-back"
                  aria-hidden="true"
                >
                  <Image
                    src={pageOnBack.image}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes="(max-width: 650px) 45vw, 450px"
                    loading="lazy"
                  />
                  <div className="book-photo-caption">
                    <span className="book-photo-kicker">A NOTE TO YOUR FUTURE SELF</span>
                    <p>{pageOnBack.note}</p>
                  </div>
                </div>
              </div>
              <div className="flipbook-under-page" aria-hidden="true">
                <Image
                  src={pageOnBack.image}
                  alt=""
                  fill
                  sizes="(max-width: 650px) 45vw, 450px"
                  loading="lazy"
                />
              </div>
            </div>
          </div>

          <div className="flipbook-controls">
            <p aria-live="polite">
              <span>{String(activeIndex + 1).padStart(2, "0")}</span>
              <span className="flipbook-control-divider">/</span>
              {String(travelPages.length).padStart(2, "0")}
              <span className="flipbook-current-place">
                {travelPages[activeIndex].place}, {travelPages[activeIndex].country}
              </span>
            </p>
            <div className="flipbook-buttons">
              <button
                type="button"
                onClick={() => turnPage("previous")}
                disabled={isTurning}
                aria-label="Turn to the previous destination"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => turnPage("next")}
                disabled={isTurning}
                aria-label="Turn to the next destination"
              >
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="flipbook-swipe-hint" id="flipbook-swipe-instructions">
            Swipe either way across the journal, or use the arrows.
          </p>
        </div>
      </div>
    </section>
  );
}

function JournalNotePage({
  page,
  pageNumber,
}: {
  page: TravelPage;
  pageNumber: number;
}) {
  return (
    <div className="flipbook-left-paper">
      <span className="book-page-number">
        {String(pageNumber).padStart(2, "0")}
      </span>
      <div className="book-note">
        <Sparkles
          className="book-note-mark"
          size={21}
          aria-hidden="true"
        />
        <p>{page.thought}</p>
        <span className="book-note-line" />
        <small>A field note from {page.place}.</small>
      </div>
      <div className="book-postmark" aria-hidden="true">
        <CompassMark />
      </div>
    </div>
  );
}

function CompassMark() {
  return (
    <svg viewBox="0 0 48 48" role="presentation">
      <circle cx="24" cy="24" r="18" />
      <path d="m30 18-4 9-9 4 4-9 9-4Z" />
      <path d="M24 6v4M42 24h-4M24 42v-4M6 24h4" />
    </svg>
  );
}
