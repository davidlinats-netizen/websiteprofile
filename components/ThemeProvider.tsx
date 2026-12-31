"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

export type Theme = "dark" | "light";

const ThemeContext = createContext<{
  theme: Theme;
  toggle: (origin?: HTMLElement) => void;
}>({
  theme: "dark",
  toggle: () => {},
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

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, snapshotTheme, () => "dark" as Theme);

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

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
