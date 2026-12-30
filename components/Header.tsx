"use client";

import Link from "next/link";

import { List, X } from "@phosphor-icons/react";
import { useId, useState } from "react";
import { useTheme, type Season } from "./ThemeProvider";

const SEASON_CHOICES: { id: Season; label: string; shortLabel?: string }[] = [
  { id: "none", label: "Classic" },
  { id: "christmas", label: "Xmas" },
  { id: "newyear", label: "New Year", shortLabel: "NY" },
];

export function Header({ isAboutPage = false }: { isAboutPage?: boolean }) {
  const { theme, toggle, season, setSeason } = useTheme();
  const cutout = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  return <header className="site-header" onKeyDown={event => { if (event.key === "Escape") setMenuOpen(false); }}>
    <div className="xmas-lights" aria-hidden="true">
      {Array.from({ length: 16 }, (_, idx) => <span key={idx} />)}
    </div>
    <div className="ny-shimmer" aria-hidden="true">
      {Array.from({ length: 12 }, (_, idx) => <span key={idx} />)}
    </div>
    <div className="header-inner container">
      <Link className="wordmark" href={isAboutPage ? "/" : "#home"} aria-label="DAVID home" onClick={() => setMenuOpen(false)}>DAVID</Link>
      <nav id="main-navigation" className={`main-navigation ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
        {[ ["About", "about"], ["Work", "work"], ["Services", "services"], ["Tools", "tools"], ["Contact", "contact"] ].map(([label, id]) => <Link key={id} href={id === "about" ? "/about" : `${isAboutPage ? "/" : ""}#${id === "contact" ? "whatsapp-contact" : id}`} aria-current={id === "about" && isAboutPage ? "page" : undefined} onClick={event => { setMenuOpen(false); if (id === "contact" && !isAboutPage && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); history.replaceState(null, "", "#whatsapp-contact"); window.dispatchEvent(new Event("portfolio-contact")); } }}>{label}</Link>)}
      </nav>
      <div className="header-actions">
        <div className="season-pills" role="group" aria-label="Seasonal theme">
          {SEASON_CHOICES.map(choice => (
            <button
              key={choice.id}
              type="button"
              data-season-choice={choice.id}
              aria-pressed={season === choice.id}
              aria-label={`${choice.label} theme`}
              onClick={() => setSeason(choice.id)}
            >
              {choice.shortLabel ? (
                <>
                  <span className="season-label-full">{choice.label}</span>
                  <span className="season-label-short" aria-hidden="true">{choice.shortLabel}</span>
                </>
              ) : choice.label}
            </button>
          ))}
        </div>
        <button type="button" className="icon-button theme-toggle" onClick={event => toggle(event.currentTarget)} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
          <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <mask id={cutout} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
              <rect width="24" height="24" fill="white" />
              <circle className="theme-cutout" cx="17" cy="7" r="7" fill="black" />
            </mask>
            <circle className="theme-disc" cx="12" cy="12" r="5" fill="currentColor" mask={`url(#${cutout})`} />
            <path className="theme-rays" d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <button className="icon-button menu-toggle" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={23} /> : <List size={23} />}</button>
      </div>
    </div>
  </header>;
}
