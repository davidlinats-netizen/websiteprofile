"use client";

import Link from "next/link";

import { List, X } from "@phosphor-icons/react";
import { useId, useState } from "react";
import { useTheme } from "./ThemeProvider";

export function Header({ isAboutPage = false }: { isAboutPage?: boolean }) {
  const { theme, toggle } = useTheme();
  const cutout = useId();
  const [menuOpen, setMenuOpen] = useState(false);

  function triggerCelebration() {
    window.dispatchEvent(new Event("portfolio-ny-celebrate"));
  }

  return <header className="site-header" onKeyDown={event => { if (event.key === "Escape") setMenuOpen(false); }}>
    <div className="ny-shimmer" aria-hidden="true">
      {Array.from({ length: 14 }, (_, idx) => <span key={idx} />)}
    </div>
    <div className="header-inner container">
      <Link className="wordmark" href={isAboutPage ? "/" : "#home"} aria-label="DAVID home" onClick={() => setMenuOpen(false)}>DAVID</Link>
      <nav id="main-navigation" className={`main-navigation ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
        {[ ["About", "about"], ["Work", "work"], ["Services", "services"], ["Tools", "tools"], ["Contact", "contact"] ].map(([label, id]) => <Link key={id} href={id === "about" ? "/about" : `${isAboutPage ? "/" : ""}#${id === "contact" ? "whatsapp-contact" : id}`} aria-current={id === "about" && isAboutPage ? "page" : undefined} onClick={event => { setMenuOpen(false); if (id === "contact" && !isAboutPage && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); history.replaceState(null, "", "#whatsapp-contact"); window.dispatchEvent(new Event("portfolio-contact")); } }}>{label}</Link>)}
      </nav>
      <div className="header-actions">
        <button
          type="button"
          className="ny-year-badge"
          onClick={triggerCelebration}
          aria-label="Happy New Year 2027 — launch celebratory fireworks"
          title="Happy New Year 2027"
        >
          <span className="ny-year-star" aria-hidden="true" />
          <span>2027</span>
        </button>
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
