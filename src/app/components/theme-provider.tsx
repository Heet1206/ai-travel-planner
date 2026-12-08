"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

export const themes = ["meadow", "ocean", "sunset", "midnight"] as const;
export type Theme = (typeof themes)[number];

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const storageKey = "tripwise-theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);
const listeners = new Set<() => void>();
let storageReadFailed = false;

function isTheme(value: string | null): value is Theme {
  return themes.some((theme) => theme === value);
}

function readStoredTheme(): Theme {
  try {
    const savedTheme = window.localStorage.getItem(storageKey);
    return isTheme(savedTheme) ? savedTheme : "meadow";
  } catch (error) {
    if (!storageReadFailed) {
      console.error("Unable to read the saved TripWise theme.", error);
      storageReadFailed = true;
    }
    return "meadow";
  }
}

let clientTheme: Theme =
  typeof window === "undefined" ? "meadow" : readStoredTheme();

function getSnapshot(): Theme {
  return clientTheme;
}

function getServerSnapshot(): Theme {
  return "meadow";
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  function handleStorageChange(event: StorageEvent) {
    if (event.key !== storageKey && event.key !== null) return;
    clientTheme = readStoredTheme();
    listener();
  }

  window.addEventListener("storage", handleStorageChange);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorageChange);
  };
}

function saveTheme(theme: Theme) {
  clientTheme = theme;
  try {
    window.localStorage.setItem(storageKey, theme);
  } catch (error) {
    console.error("Unable to save the TripWise theme.", error);
  }

  listeners.forEach((listener) => listener());
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const changeTheme = useCallback((nextTheme: Theme) => {
    document.documentElement.dataset.theme = nextTheme;
    saveTheme(nextTheme);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme: changeTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider.");
  }
  return context;
}
