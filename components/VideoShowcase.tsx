"use client";

import Image from "next/image";
import { useState } from "react";
import { Play, Pause } from "@phosphor-icons/react";
import { categories, videos, getVideoContext, type Category, type PortfolioVideo } from "@/lib/videos";
import { usePortfolio } from "./PortfolioProvider";
import { Marquee } from "./Marquee";

function VideoCard({ video, duplicate, selected, onSelect }: { video: PortfolioVideo; duplicate: boolean; selected: boolean; onSelect: (id: string) => void }) {
  const context = getVideoContext(video);
  return <button type="button" className="video-card work-selectable-card" tabIndex={duplicate ? -1 : 0} aria-current={selected ? "true" : undefined} onClick={() => onSelect(video.id)}>
    <span className="sr-only">Select video: </span>
    <span className="video-thumbnail">
      <Image src={video.poster ?? ("/assets/posters/" + video.id + ".jpg")} alt="" fill sizes="(max-width: 767px) 72vw, 300px" />
      {video.contentWarning && <span className="video-content-warning"><strong>Content warning</strong><span className="video-content-warning-body">{video.contentWarning}</span></span>}
      <span className="play-indicator" aria-hidden="true"><Play size={22} weight="fill" /></span>
    </span>
    <span className="video-caption"><span className="video-title">{context.title}</span><span className="video-context">{context.description}</span></span>
  </button>;
}

export function VideoShowcase() {
  const [motionPaused, setMotionPaused] = useState(false);
  const [category, setCategory] = useState<Category | "All">("All");
  const { videoId, openVideo } = usePortfolio();
  const filtered = category === "All" ? videos : videos.filter(video => video.category === category);
  const galleryPaused = motionPaused || Boolean(videoId);
  return <section id="work" className="section work-section" aria-labelledby="work-heading">
    <div className="container">
      <div className="section-title-row"><div><h2 id="work-heading">Small screen.<br />Big impression.</h2></div><p className="work-introduction">Browse samples by format below, then select one to watch.</p></div>
    </div>
    <div className="gallery-shell container">
      <div className="work-toolbar"><div className="category-filters" role="group" aria-label="Filter videos by category">{(["All", ...categories] as const).map(item => <button key={item} className="filter-button" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div></div>

      <Marquee key={category} direction="right" speed={55} pauseOnHover={false} paused={galleryPaused} label="Video samples" className="video-marquee" renderItems={duplicate => filtered.map(video => <VideoCard key={video.id} video={video} duplicate={duplicate} selected={video.id === videoId} onSelect={openVideo} />)} />
      <div className="work-footer"><button className="gallery-motion-toggle" aria-pressed={galleryPaused} onClick={() => setMotionPaused(value => !value)}>{motionPaused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}{motionPaused ? "Resume scrolling" : "Pause scrolling"}</button><p className="gallery-browse-hint">Drag or swipe, then select a sample to watch.</p></div>
    </div>
  </section>;
}
