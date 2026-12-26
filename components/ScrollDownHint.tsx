"use client";

import { useEffect, useState } from "react";

const IDLE_APPEAR_MS = 5000;
const AUTO_VANISH_MS = 5000;
const HERO_SCROLL_THRESHOLD_PX = 80;

export function ScrollDownHint() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let appearTimer = 0;
    let vanishTimer = 0;

    function clearTimers() {
      window.clearTimeout(appearTimer);
      window.clearTimeout(vanishTimer);
    }

    function canShowOnHero() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight > 48;
      return scrollable && window.scrollY <= HERO_SCROLL_THRESHOLD_PX;
    }

    function scheduleAppear() {
      clearTimers();
      if (document.hidden || !canShowOnHero()) return;
      appearTimer = window.setTimeout(() => {
        if (document.hidden || !canShowOnHero()) return;
        setVisible(true);
        vanishTimer = window.setTimeout(() => {
          setVisible(false);
        }, AUTO_VANISH_MS);
      }, IDLE_APPEAR_MS);
    }

    function handleInteraction() {
      setVisible(false);
      scheduleAppear();
    }

    function handleVisibility() {
      if (document.hidden) {
        clearTimers();
        setVisible(false);
      } else {
        scheduleAppear();
      }
    }

    setVisible(false);
    scheduleAppear();

    window.addEventListener("scroll", handleInteraction, { passive: true });
    window.addEventListener("mousemove", handleInteraction, { passive: true });
    window.addEventListener("wheel", handleInteraction, { passive: true });
    window.addEventListener("touchstart", handleInteraction, { passive: true });
    window.addEventListener("pointerdown", handleInteraction, { passive: true });
    window.addEventListener("keydown", handleInteraction, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearTimers();
      window.removeEventListener("scroll", handleInteraction);
      window.removeEventListener("mousemove", handleInteraction);
      window.removeEventListener("wheel", handleInteraction);
      window.removeEventListener("touchstart", handleInteraction);
      window.removeEventListener("pointerdown", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <div
      className={visible ? "scroll-down-hint is-visible" : "scroll-down-hint"}
      data-visible={visible ? "true" : "false"}
      aria-hidden="true"
    >
      <span>scroll down</span>
      <svg className="scroll-down-hint-arrow" width="48" height="17" viewBox="0 0 52 18" fill="none">
        <path d="M4.5 2.8H47.5L26 10.1Z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M4.5 7.4L26 14.7L47.5 7.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
