"use client";

import { useEffect, useRef, Fragment } from "react";
import { animate } from "motion";

const headline = "I edit videos and create AI-powered ads for brands and creators.";

export function AboutIntroHeading() {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const heading = ref.current;
    if (!heading || !window.IntersectionObserver) return;
    const words = Array.from(heading.querySelectorAll<HTMLElement>(".about-intro-word"));
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const animations: ReturnType<typeof animate>[] = [];
    let played = false;
    const restore = () => {
      animations.forEach(animation => animation.cancel());
      words.forEach(word => {
        for (const property of ["opacity", "transform", "color"]) word.style.removeProperty(property);
      });
    };
    const observer = new IntersectionObserver(entries => {
      if (played || preference.matches || !entries.some(entry => entry.isIntersecting)) return;
      played = true;
      observer.disconnect();
      const finalColor = getComputedStyle(heading).color;
      words.forEach((word, index) => {
        animations.push(animate(word, {
          opacity: [0, 1],
          y: [Math.random() * 100 - 50, 0],
          rotate: [Math.random() * 90 - 45, 0],
          scale: [0.3, 1],
          color: [`hsl(${Math.random() * 360}, 85%, 75%)`, finalColor],
        }, {
          type: "spring",
          damping: 12,
          stiffness: 200,
          delay: index * 0.05,
          onComplete: () => word.style.removeProperty("color"),
        }));
      });
    }, { threshold: 0.3 });
    if (!preference.matches) observer.observe(heading);
    const onPreferenceChange = () => {
      if (preference.matches) {
        heading.classList.add("about-intro-static");
        played = true;
        observer.disconnect();
        restore();
      }
    };
    preference.addEventListener("change", onPreferenceChange);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", onPreferenceChange);
      restore();
    };
  }, []);

  return <h2 ref={ref} className="about-intro" aria-label={headline}>
    <span aria-hidden="true">{headline.split(" ").map((word, index) => (
      <Fragment key={index}>{index > 0 && " "}<span className="about-intro-word" style={{ display: "inline-block" }}>{word}</span></Fragment>
    ))}</span>
  </h2>;
}
