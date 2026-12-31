import { siteConfig } from "@/lib/site-config";

import { PortraitCard } from "@/components/PortraitCard";
import { ScrollDownHint } from "@/components/ScrollDownHint";

export function Hero() {
  return <section className="hero" id="home" aria-labelledby="hero-heading">
    <div className="ny-hero-watermark" aria-hidden="true">2027</div>
    <div className="hero-content container">
      <div className="hero-copy">
        <p className="ny-hero-badge"><span className="ny-hero-badge-star" aria-hidden="true" /><span>Happy New Year 2027</span></p>
        <h1 id="hero-heading"><span>Your ideas</span><span>Worth watching</span></h1>
        <p className="hero-introduction">{siteConfig.introduction}</p>
      </div>
      <PortraitCard />
    </div>
    <ScrollDownHint />
  </section>;
}
