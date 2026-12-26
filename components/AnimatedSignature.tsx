"use client";

import { useLayoutEffect, useRef } from "react";
import { draw, presets } from "@penwell/draw-on/core";

export function AnimatedSignature({ onView = false }: { onView?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const svg = ref.current!;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const nib = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    nib.setAttribute("class", "signature-nib");
    nib.setAttribute("r", "4");
    nib.setAttribute("fill", "#ffcc80");
    const drawing = motion.matches ? undefined : draw(svg, {
      ...presets.signature, autoplay: false, speed: 570, pen: { element: nib },
    });
    let observer: IntersectionObserver | undefined;
    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      observer?.disconnect();
      svg.dataset.phase = "complete";
      drawing?.destroy();
    }
    const reduce = () => { if (motion.matches) finish(); };
    const hide = () => { if (document.hidden) finish(); };
    function play() {
      if (finished || !drawing) return;
      observer?.disconnect();
      svg.dataset.phase = "running";
      void drawing.play().then(completed => { if (completed) finish(); });
    }
    if (!drawing || document.hidden) finish();
    else if (onView && window.IntersectionObserver) {
      svg.dataset.phase = "waiting";
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) play();
      });
      observer.observe(svg);
    } else if (onView) finish();
    else play();
    motion.addEventListener("change", reduce);
    document.addEventListener("visibilitychange", hide);
    return () => {
      finish();
      motion.removeEventListener("change", reduce);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [onView]);

  return <svg ref={ref} className="about-signature" viewBox="0 0 484 161" width="484" height="161" role="img" aria-label="David Linatoc signature" data-phase="static">
    <g fill="none" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {strokes.map(d => <path key={d} className="signature-trace" d={d} />)}
    </g>
  </svg>;
}

// Hand-traced reveal guides in the supplied SVG's 484 × 161 coordinates.
// The same paths serve as both the animated ink and the finished signature.
const strokes = [
  "M66 70 C20 72 25 53 61 35 C103 14 169 6 194 21 C231 43 179 77 139 99 C94 124 18 155 15 144 C10 130 85 99 139 86 C178 75 219 70 254 68",
  "M116 32 C112 52 94 91 80 123",
  "M182 95 C180 89 169 97 165 104 C157 115 177 104 184 98 C179 113 186 109 195 103",
  "M193 95 C193 119 199 106 212 88",
  "M212 96 C198 114 214 109 224 102",
  "M217 86 L215 89",
  "M236 96 C230 88 216 106 223 108 C232 111 247 86 259 62 C250 82 245 95 242 103 C237 114 247 105 254 100",
  "M363 21 C353 53 333 91 311 119 C296 138 281 145 280 139 C280 125 347 119 419 132",
  "M347 96 C334 116 349 107 358 102",
  "M351 86 L349 89",
  "M355 107 C361 97 370 90 371 96 C364 107 367 111 384 102",
  "M398 95 C393 88 376 103 380 107 C383 112 395 102 400 98 C394 115 407 106 412 103",
  "M424 60 C416 78 408 93 407 102 C405 115 421 107 430 100",
  "M408 73 L433 73",
  "M439 96 C429 89 421 109 433 108 C445 107 447 93 439 96",
  "M459 94 C449 89 437 102 445 106 C452 112 464 106 471 101",
] as const;
