"use client";

import { useState } from "react";
import { ImagePopup } from "./ImagePopup";

export function VibeCoding({ children }: { children: React.ReactNode }) {
  const [preview, setPreview] = useState(false);

  function swap(event: React.MouseEvent<HTMLButtonElement>) {
    const cards = event.currentTarget.parentElement!.querySelectorAll(".about-card");
    setPreview(!preview);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cards.forEach((card, index) => {
      card.getAnimations().forEach(animation => animation.cancel());
      const incoming = index === Number(!preview);
      const side = index ? 1 : -1;
      card.animate([
        { opacity: incoming ? 0 : 1, transform: incoming ? "scale(.88)" : "none", zIndex: incoming ? 0 : 1 },
        { opacity: 1, transform: `translateX(${side * 7}%) rotate(${side * 3}deg) scale(.76)` },
        { opacity: incoming ? 1 : 0, transform: incoming ? "none" : "scale(.88)", zIndex: incoming ? 1 : 0 },
      ], { duration: 560, easing: "ease-in-out" });
    });
  }

  return (
    <div className="workflow-deck">
      <div className="about-card about-automation" inert={preview}>{children}</div>
      <div className="about-card about-automation" inert={!preview}>
        <div className="about-supporting-copy">
          <p className="about-eyebrow">Vibe coding</p>
          <h2>Wise One.<br />My personal task board.</h2>
          <p>I built this website with AI to keep track of my video edits. I can check deadlines, flag priorities, and move each edit from my to-do list through revisions to delivery.</p>
          <p className="about-enlarge-hint">Select the board to enlarge ↗</p>
        </div>
        <figure>
          <ImagePopup source="/assets/images/wise-one-board.webp" description="Wise One Kanban board showing tasks from To Do through Revision and Checking to Done" title="Wise One task board" width={1916} height={913} sizes="(max-width: 767px) 100vw, 480px" />
        </figure>
      </div>
      <span className="workflow-count" role="status">{preview ? "02" : "01"} / 02</span>
      <button type="button" aria-label={preview ? "Show automation workflows" : "Show Wise One task board"} onClick={swap}>
        {/* Tabler Icons: chevron-compact-right, MIT, Paweł Kuna */}
        <svg aria-hidden="true" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 4l3 8l-3 8" />
        </svg>
      </button>
    </div>
  );
}