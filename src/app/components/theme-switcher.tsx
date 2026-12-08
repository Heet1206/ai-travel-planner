"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Palette } from "lucide-react";
import { themes, useTheme, type Theme } from "./theme-provider";

const themeLabels: Record<Theme, string> = {
  meadow: "Meadow",
  ocean: "Ocean",
  sunset: "Sunset",
  midnight: "Midnight",
};

export default function ThemeSwitcher({
  className = "",
}: {
  className?: string;
}) {
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div
      className={`theme-switcher${className ? ` ${className}` : ""}`}
      ref={containerRef}
    >
      <button
        type="button"
        className="theme-trigger"
        aria-label={`Choose a color theme. Current theme: ${themeLabels[theme]}`}
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((open) => !open)}
      >
        <Palette size={16} aria-hidden="true" />
        <span className="theme-trigger-label">{themeLabels[theme]}</span>
        <ChevronDown
          className={isOpen ? "theme-chevron is-open" : "theme-chevron"}
          size={14}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="theme-menu" id={menuId} aria-label="Color themes">
          <p className="theme-menu-heading">Choose your palette</p>
          <div className="theme-options">
            {themes.map((option) => (
              <button
                type="button"
                className="theme-option"
                key={option}
                aria-pressed={theme === option}
                onClick={() => {
                  setTheme(option);
                  setIsOpen(false);
                }}
              >
                <span
                  className="theme-option-swatch"
                  data-theme-choice={option}
                  aria-hidden="true"
                />
                <span>{themeLabels[option]}</span>
                {theme === option && (
                  <Check
                    className="theme-option-check"
                    size={15}
                    aria-hidden="true"
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
