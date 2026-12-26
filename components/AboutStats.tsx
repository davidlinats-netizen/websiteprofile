"use client";

import { useEffect, useRef } from "react";

// Current owner-supplied figures.
const stats = [
  { label: "Videos edited", caption: "Short-form, ads & UGC", value: 200, suffix: "+", icon: "video" },
  { label: "Avg. turnaround", caption: "Typical first draft", value: 48, unit: "hrs", icon: "clock" },
] as const;
const formatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function StatIcon({ kind }: { kind: "video" | "clock" }) {
  if (kind === "video") {
    return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2.5" />
      <path d="M10 9.5 15 12l-5 2.5z" />
    </svg>;
  }
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>;
}

export function AboutStats() {
  const ref = useRef<HTMLDListElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const targets = Array.from(element.querySelectorAll<HTMLElement>("[data-count-to]")).map(node => ({
      node,
      value: Number(node.dataset.countTo),
    }));
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let epoch = 0;
    let started = false;
    let complete = false;

    function finish() {
      complete = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      for (const { node, value } of targets) node.textContent = formatter.format(value);
      element!.dataset.phase = "complete";
    }

    function tick(now: number) {
      if (complete) return;
      const progress = Math.min(1, Math.max(0, (now - epoch) / 1600));
      const eased = 1 - Math.pow(1 - progress, 3);
      for (const { node, value } of targets) {
        const next = formatter.format(Math.round(value * eased));
        if (node.textContent !== next) node.textContent = next;
      }
      if (progress === 1) { finish(); return; }
      frame = requestAnimationFrame(tick);
    }

    const observer = window.IntersectionObserver ? new IntersectionObserver(entries => {
      if (started || complete || !entries.some(entry => entry.isIntersecting)) return;
      started = true;
      observer?.disconnect();
      element.dataset.phase = "running";
      epoch = performance.now();
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.45 }) : undefined;

    // The server-rendered final values remain readable without animation support or JS.
    if (motion.matches || !observer) { finish(); return; }
    for (const { node } of targets) node.textContent = "0";
    element.dataset.phase = "waiting";
    observer.observe(element);

    const reduceMotion = () => { if (motion.matches) finish(); };
    const hide = () => { if (document.hidden && started) finish(); };
    motion.addEventListener("change", reduceMotion);
    document.addEventListener("visibilitychange", hide);
    return () => {
      finish();
      motion.removeEventListener("change", reduceMotion);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);

  return <dl ref={ref} className="about-card about-stats" aria-label="Editing at a glance" data-phase="static">
    {stats.map(stat => {
      const value = formatter.format(stat.value);
      const accessibleText = "suffix" in stat ? `${value}${stat.suffix}` : `${value} ${stat.unit}`;
      return <div className="about-stat" key={stat.label}>
        <div className="about-stat-main">
          <dt>
            <span className="about-stat-title">{stat.label}</span>
            <span className="about-stat-sub">{stat.caption}</span>
          </dt>
          <dd>
            <span className="about-stat-accessible">{accessibleText}</span>
            <span aria-hidden="true">
              <span className="about-stat-value" data-count-to={stat.value}>{value}</span>
              {"suffix" in stat
                ? <span className="about-stat-plus">{stat.suffix}</span>
                : <> <span className="about-stat-unit">{stat.unit}</span></>}
            </span>
          </dd>
        </div>
        <span className="about-stat-icon" aria-hidden="true">
          <StatIcon kind={stat.icon} />
        </span>
      </div>;
    })}
  </dl>;
}
