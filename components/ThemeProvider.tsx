"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

export type Theme = "dark" | "light";
export type Season = "none" | "christmas" | "newyear";

const VALID_SEASONS = new Set<Season>(["none", "christmas", "newyear"]);

const ThemeContext = createContext<{
  theme: Theme;
  toggle: (origin?: HTMLElement) => void;
  season: Season;
  setSeason: (next: Season) => void;
}>({
  theme: "dark",
  toggle: () => {},
  season: "christmas",
  setSeason: () => {},
});

function subscribeTheme(callback: () => void) {
  window.addEventListener("themechange", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("themechange", callback);
    window.removeEventListener("storage", callback);
  };
}
function snapshotTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function subscribeSeason(callback: () => void) {
  window.addEventListener("seasonchange", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("seasonchange", callback);
    window.removeEventListener("storage", callback);
  };
}
function snapshotSeason(): Season {
  const value = document.documentElement.dataset.season as Season | undefined;
  return value && VALID_SEASONS.has(value) ? value : "christmas";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, snapshotTheme, () => "dark" as Theme);
  const season = useSyncExternalStore(subscribeSeason, snapshotSeason, () => "christmas" as Season);

  function toggle(origin?: HTMLElement) {
    const next = snapshotTheme() === "dark" ? "light" : "dark";
    const bounds = origin?.getBoundingClientRect();
    const apply = () => {
      const root = document.documentElement;
      root.style.setProperty("--theme-reveal-origin", bounds ? `${bounds.left + bounds.width / 2}px ${bounds.top + bounds.height / 2}px` : "50% 50%");
      root.dataset.theme = next;
      try { localStorage.setItem("daviid-theme", next); } catch { /* Private browsing still supports the toggle. */ }
      window.dispatchEvent(new Event("themechange"));
    };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(apply);
    else apply();
  }

  function setSeason(next: Season) {
    const safe: Season = VALID_SEASONS.has(next) ? next : "none";
    document.documentElement.dataset.season = safe;
    try { localStorage.setItem("daviid-season", safe); } catch { /* Private browsing still supports the switcher. */ }
    window.dispatchEvent(new Event("seasonchange"));
  }

  return <ThemeContext.Provider value={{ theme, toggle, season, setSeason }}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
