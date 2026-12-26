"use client";

import { useState } from "react";
import portrait from "@/Myself/My picture.png";
import { siteConfig } from "@/lib/site-config";
import TiltedCard, { TiltedCardLayer } from "./TiltedCard";
import { AnimatedSignature } from "./AnimatedSignature";

export function PortraitCard() {
  const [signatureReady, setSignatureReady] = useState(false);
  return <div className="hero-portrait">
    <TiltedCard
      imageSrc={portrait.src}
      altText="DAVID wearing glasses and a dark blazer"
      captionText={`Meet ${siteConfig.name}`}
      containerHeight="100%"
      containerWidth="100%"
      imageHeight="100%"
      imageWidth="100%"
      rotateAmplitude={12}
      scaleOnHover={1.05}
      glare={0.5}
      shadow={0.5}
      gyroscope={false}
      onFlipComplete={flipped => { if (flipped) setSignatureReady(true); }}
      backContent={<div className="portrait-bio-content">
        <span className="portrait-eyebrow">Behind the edits</span>
        <div className="portrait-signature-space">{signatureReady && <AnimatedSignature />}</div>
        <p className="portrait-personal-line"><span>A little curiosity.</span>{" "}<span>A lot of fine-tuning.</span></p>
      </div>}
    >
      <TiltedCardLayer depth={30}>
        <div className="portrait-caption"><span>{siteConfig.name}</span><span>Behind the edits</span></div>
      </TiltedCardLayer>
    </TiltedCard>
  </div>;
}
