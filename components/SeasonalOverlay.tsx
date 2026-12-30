"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "./ThemeProvider";

interface Point {
  x: number;
  y: number;
}

interface Drip {
  t: number;
  idx: number;
  depth: number;
  lobeW: number;
  shoulderT: number;
  shoulderDepth: number;
  shoulderW: number;
  x: number;
  y: number;
  hasCrumb: boolean;
}

interface CornerRadii {
  lx: number;
  ly: number;
  rx: number;
  ry: number;
}

interface Grain {
  x: number;
  y: number;
  r: number;
  sparkle: boolean;
  cool: boolean;
  phase: number;
}

interface DriftProfile {
  width: number;
  path: Path2D;
  topPath: Path2D;
  botPath: Path2D;
  crestPath: Path2D;
  topPts: Point[];
  botPts: Point[];
  ridgePts: Point[];
  baseY: number[];
  steps: number;
  minY: number;
  maxY: number;
  drips: Drip[];
  grains: Grain[];
  leftInset: number;
  rightInset: number;
  span: number;
}

interface ClipBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Surface {
  el: HTMLElement;
  rect: DOMRect;
  tier: "heavy" | "medium" | "floating" | "input";
  profile: DriftProfile;
  clip: ClipBox | null;
  stableKey: string;
}

interface SurfaceState {
  segs: Float32Array;
  segAt: Float64Array;
  intact: boolean;
  jitterUntil: number;
  jitterAmp: number;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  sway: number;
  alpha: number;
  soft: boolean;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  sway: number;
  alpha: number;
  rgb: string;
}

interface Burst {
  cx: number;
  cy: number;
  rgb: string;
  maxR: number;
  sparks: { dx: number; dy: number; r: number }[];
  age: number;
  life: number;
}

interface Clump {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  maxVy: number;
  r: number;
  age: number;
  life: number;
  isChunk: boolean;
  canSplit: boolean;
  rot: number;
  vrot: number;
  sway: number;
  phase: number;
}

interface Puff {
  x: number;
  y: number;
  r: number;
  maxR: number;
  age: number;
  life: number;
}

const SNOW_SELECTOR = [
  ".site-header",
  ".filter-button",
  ".video-card",
  ".gallery-motion-toggle",
  ".services-section",
  ".service-card",
  ".contact-project-panel",
  ".whatsapp-button",
  ".assistant-launcher",
  ".about-card",
  ".about-details",
  ".breakdown-video-frame",
  'input[type="text"]',
  'input[type="search"]',
  'input[type="email"]',
  "input:not([type])",
  "textarea",
  "select",
].join(", ");

const TEXT_INPUT_SELECTOR = 'input[type="text"], input[type="search"], input[type="email"], input:not([type]), textarea';

function hashStr(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number): () => number {
  let t = a >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSmoothPath(pts: Point[], closed: boolean, botPts?: Point[]): Path2D {
  const p = new Path2D();
  if (!pts.length) return p;
  p.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    p.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const lastTop = pts[pts.length - 1];
  p.lineTo(lastTop.x, lastTop.y);
  if (closed && botPts && botPts.length) {
    const lastBot = botPts[botPts.length - 1];
    const endCapR = Math.min(1.2, Math.max(0.4, Math.abs(lastBot.y - lastTop.y) * 0.35));
    p.quadraticCurveTo(lastTop.x + endCapR, (lastTop.y + lastBot.y) * 0.5, lastBot.x, lastBot.y);
    for (let i = botPts.length - 2; i > 0; i--) {
      const mx = (botPts[i].x + botPts[i - 1].x) * 0.5;
      const my = (botPts[i].y + botPts[i - 1].y) * 0.5;
      p.quadraticCurveTo(botPts[i].x, botPts[i].y, mx, my);
    }
    p.lineTo(botPts[0].x, botPts[0].y);
    const startCapR = Math.min(1.2, Math.max(0.4, Math.abs(botPts[0].y - pts[0].y) * 0.35));
    p.quadraticCurveTo(pts[0].x - startCapR, (pts[0].y + botPts[0].y) * 0.5, pts[0].x, pts[0].y);
    p.closePath();
  }
  return p;
}

function findNearestIndex(pts: Point[], x: number): number {
  let lo = 0;
  let hi = pts.length - 1;
  if (x <= pts[0].x) return 0;
  if (x >= pts[hi].x) return hi;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].x <= x) lo = mid;
    else hi = mid;
  }
  return x - pts[lo].x <= pts[hi].x - x ? lo : hi;
}

function parseCornerRadius(raw: string): [number, number] {
  const parts = raw.trim().split(/\s+/);
  const x = parseFloat(parts[0]) || 0;
  const y = parts.length > 1 ? (parseFloat(parts[1]) || 0) : x;
  return [Math.max(0, x), Math.max(0, y)];
}

function getSurfaceBox(el: HTMLElement): HTMLElement {
  if (el.classList.contains("video-card")) {
    return el.querySelector<HTMLElement>(".video-thumbnail") ?? el;
  }
  return el;
}

function getRadiusSource(el: HTMLElement): HTMLElement {
  return getSurfaceBox(el);
}

function measureCornerRadii(el: HTMLElement, rect: DOMRect): CornerRadii {
  const src = getRadiusSource(el);
  const cs = getComputedStyle(src);
  const srcRect = src === el ? rect : src.getBoundingClientRect();
  const w = Math.max(1, srcRect.width);
  const h = Math.max(1, srcRect.height);
  const [tlx, tly] = parseCornerRadius(cs.borderTopLeftRadius);
  const [trx, try_] = parseCornerRadius(cs.borderTopRightRadius);
  const [, bly] = parseCornerRadius(cs.borderBottomLeftRadius);
  const [, bry] = parseCornerRadius(cs.borderBottomRightRadius);

  let scale = 1;
  if (tlx + trx > w) scale = Math.min(scale, w / (tlx + trx));
  if (tly + bly > h) scale = Math.min(scale, h / (tly + bly));
  if (try_ + bry > h) scale = Math.min(scale, h / (try_ + bry));

  return {
    lx: Math.min(w * 0.5, tlx * scale),
    ly: Math.min(h * 0.5, tly * scale),
    rx: Math.min(w * 0.5, trx * scale),
    ry: Math.min(h * 0.5, try_ * scale),
  };
}

function sampleTopCurve(x: number, width: number, radii: CornerRadii): { y: number; cosSlope: number } {
  if (radii.lx > 0.5 && radii.ly > 0.5 && x < radii.lx) {
    const ux = Math.min(0.995, Math.max(0, (radii.lx - x) / radii.lx));
    const uy = Math.sqrt(Math.max(0.0025, 1 - ux * ux));
    const nx = ux / radii.lx;
    const ny = uy / radii.ly;
    const cosSlope = ny / Math.hypot(nx, ny);
    return { y: radii.ly * (1 - uy), cosSlope };
  }
  if (radii.rx > 0.5 && radii.ry > 0.5 && x > width - radii.rx) {
    const ux = Math.min(0.995, Math.max(0, (x - (width - radii.rx)) / radii.rx));
    const uy = Math.sqrt(Math.max(0.0025, 1 - ux * ux));
    const nx = ux / radii.rx;
    const ny = uy / radii.ry;
    const cosSlope = ny / Math.hypot(nx, ny);
    return { y: radii.ry * (1 - uy), cosSlope };
  }
  return { y: 0, cosSlope: 1 };
}

function getStableKey(el: HTMLElement, fallbackIdx = 0): string {
  if (el.id) return "id:" + el.id;
  if (el.classList.contains("site-header")) return "site-header";
  if (el.classList.contains("assistant-launcher")) return "assistant-launcher";
  if (el.classList.contains("services-section")) return "services-section";
  if (el.classList.contains("contact-project-panel")) return "contact-project-panel";
  if (el.classList.contains("whatsapp-button")) return "whatsapp-button";
  if (el.classList.contains("gallery-motion-toggle")) return "gallery-motion-toggle";
  if (el.classList.contains("about-details")) return "about-details";
  if (el.classList.contains("service-card")) {
    const title = el.querySelector(".service-card-title")?.textContent?.trim();
    return "service:" + (title || fallbackIdx);
  }
  if (el.classList.contains("about-card")) {
    const heading = el.querySelector("h2, .about-eyebrow, .about-photo-label")?.textContent?.trim();
    return "about:" + (heading || fallbackIdx);
  }
  if (el.classList.contains("filter-button")) {
    return "filter:" + (el.textContent?.trim() || fallbackIdx);
  }
  if (el.classList.contains("video-card")) {
    const title = el.querySelector(".video-title")?.textContent?.trim();
    return "video:" + (title || fallbackIdx) + ":" + fallbackIdx;
  }
  return "el:" + el.tagName + ":" + fallbackIdx;
}

function getSurfaceTier(el: HTMLElement): "heavy" | "medium" | "floating" | "input" {
  if (el.matches("input, textarea, select, .filter-button, .gallery-motion-toggle, .whatsapp-button")) return "input";
  if (el.classList.contains("assistant-launcher")) return "floating";
  if (el.matches(".services-section, .about-card, .contact-project-panel")) return "heavy";
  return "medium";
}

function estimateCaretX(input: HTMLInputElement | HTMLTextAreaElement, rect: DOMRect): number {
  const pos = typeof input.selectionStart === "number" ? input.selectionStart : (input.value || "").length;
  return Math.min(rect.right - 14, rect.left + 14 + pos * 7.8);
}

export function SeasonalOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { season } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (season !== "christmas" && season !== "newyear") {
      const clearCtx = canvas.getContext("2d");
      if (clearCtx) clearCtx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;
    let nextBurst = 0;
    let nextShed = 0;
    let flakes: Flake[] = [];
    let motes: Mote[] = [];
    let bursts: Burst[] = [];
    let clumps: Clump[] = [];
    let puffs: Puff[] = [];
    let cachedNodes: HTMLElement[] = [];
    let lastSurfaces: Surface[] = [];
    let nodesDirty = true;
    let lastNodeScan = 0;
    let viewW = 1;
    let viewH = 1;
    let canvasOriginX = 0;
    let canvasOriginY = 0;

    const seedCache = new WeakMap<HTMLElement, number>();
    const radiusCache = new WeakMap<HTMLElement, { w: number; h: number; radii: CornerRadii }>();
    const profileCache = new Map<string, DriftProfile>();
    const surfaceState = new Map<string, SurfaceState>();

    function getSurfaceRadii(el: HTMLElement, rect: DOMRect): CornerRadii {
      const cached = radiusCache.get(el);
      if (cached && Math.abs(cached.w - rect.width) <= 0.8 && Math.abs(cached.h - rect.height) <= 0.8) {
        return cached.radii;
      }
      const radii = measureCornerRadii(el, rect);
      radiusCache.set(el, { w: rect.width, h: rect.height, radii });
      return radii;
    }

    function ensureSegEntry(key: string, count: number): SurfaceState | null {
      if (!key) return null;
      let entry = surfaceState.get(key);
      if (!entry || entry.segs.length !== count) {
        const segs = new Float32Array(count);
        segs.fill(1);
        entry = { segs, segAt: new Float64Array(count), intact: true, jitterUntil: 0, jitterAmp: 0 };
        surfaceState.set(key, entry);
      }
      return entry;
    }

    function getSurfaceSeed(el: HTMLElement, idx: number): number {
      let s = seedCache.get(el);
      if (s !== undefined) return s;
      const stable = getStableKey(el, idx);
      s = hashStr(stable || `${el.tagName}|${el.className}|${idx}`);
      seedCache.set(el, s);
      return s;
    }

    function getDriftProfile(width: number, tier: Surface["tier"], seed: number, radii: CornerRadii): DriftProfile {
      const wBucket = Math.max(32, Math.round(width));
      const clRadii: CornerRadii = {
        lx: Math.min(wBucket * 0.5, Math.round(radii.lx * 2) / 2),
        ly: Math.round(radii.ly * 2) / 2,
        rx: Math.min(wBucket * 0.5, Math.round(radii.rx * 2) / 2),
        ry: Math.round(radii.ry * 2) / 2,
      };
      const cacheKey = `${wBucket}|${clRadii.lx},${clRadii.ly},${clRadii.rx},${clRadii.ry}|${tier}|${seed}`;
      const cached = profileCache.get(cacheKey);
      if (cached) return cached;
      if (profileCache.size > 240) profileCache.clear();

      const rand = mulberry32(seed);
      const cfg = tier === "heavy"
        ? { inset: 8, topBase: 3.2, moundMin: 6.2, moundMax: 11.8, lipBase: 3.0, dripMin: 7.2, dripMax: 13.8, maxDrips: 6 }
        : tier === "floating"
        ? { inset: 12, topBase: 2.6, moundMin: 5.0, moundMax: 8.8, lipBase: 2.4, dripMin: 5.5, dripMax: 10.2, maxDrips: 3 }
        : tier === "input"
        ? { inset: 6, topBase: 2.0, moundMin: 4.0, moundMax: 7.2, lipBase: 2.1, dripMin: 4.6, dripMax: 8.4, maxDrips: 3 }
        : { inset: 7, topBase: 2.5, moundMin: 5.0, moundMax: 9.2, lipBase: 2.5, dripMin: 5.8, dripMax: 11.0, maxDrips: 4 };

      // Stop snow cleanly along the rounded corner (~46 deg angle of repose) so ends tuck without thin whiskers
      const curveReposeInset = 0.28;
      const rawLeftInset = clRadii.lx > 2.5 ? Math.max(2, clRadii.lx * curveReposeInset) : cfg.inset;
      const rawRightInset = clRadii.rx > 2.5 ? Math.max(2, clRadii.rx * curveReposeInset) : cfg.inset;
      const leftInset = Math.min(wBucket * 0.24, rawLeftInset);
      const rightInset = Math.min(wBucket * 0.24, rawRightInset);
      const xStart = leftInset;
      const xEnd = Math.max(xStart + 18, wBucket - rightInset);
      const span = xEnd - xStart;

      // Scale height gently on very narrow circular/pill buttons (e.g. "All")
      const narrowScale = Math.min(1, 0.54 + 0.46 * (span / 76));

      // Build dense monotonic X coordinates on curved corners + even spacing across the flat crown
      const xs: number[] = [];
      const leftCurveEnd = Math.min(xEnd, Math.max(xStart, clRadii.lx));
      const rightCurveStart = Math.max(leftCurveEnd, Math.min(xEnd, wBucket - clRadii.rx));

      if (leftCurveEnd - xStart > 1.2) {
        const cSteps = Math.max(5, Math.min(12, Math.ceil((leftCurveEnd - xStart) / 3.2)));
        for (let i = 0; i < cSteps; i++) {
          xs.push(xStart + ((leftCurveEnd - xStart) * i) / cSteps);
        }
      }
      if (rightCurveStart - leftCurveEnd > 1.2) {
        const fSteps = Math.max(8, Math.min(82, Math.round((rightCurveStart - leftCurveEnd) / 9)));
        for (let i = 0; i < fSteps; i++) {
          xs.push(leftCurveEnd + ((rightCurveStart - leftCurveEnd) * i) / fSteps);
        }
      }
      if (xEnd - rightCurveStart > 1.2) {
        const cSteps = Math.max(5, Math.min(12, Math.ceil((xEnd - rightCurveStart) / 3.2)));
        for (let i = 0; i <= cSteps; i++) {
          xs.push(rightCurveStart + ((xEnd - rightCurveStart) * i) / cSteps);
        }
      } else {
        xs.push(xEnd);
      }
      if (xs.length < 12) {
        xs.length = 0;
        const fallback = 16;
        for (let i = 0; i <= fallback; i++) xs.push(xStart + (span * i) / fallback);
      }
      const steps = xs.length - 1;

      const moundCount = Math.min(8, Math.max(2, Math.round(span / 120) + 1));
      const mounds: { t: number; h: number; halfW: number }[] = [];
      for (let m = 0; m < moundCount; m++) {
        const slotStart = 0.08 + (m / moundCount) * 0.84;
        const slotW = 0.84 / moundCount;
        const center = slotStart + (0.22 + rand() * 0.56) * slotW;
        const h = (cfg.moundMin + rand() * (cfg.moundMax - cfg.moundMin)) * narrowScale;
        const halfW = Math.max(0.055, Math.min(0.25, slotW * (0.55 + rand() * 0.45)));
        mounds.push({ t: center, h, halfW });
      }

      // Keep hanging drips inside the flatter crown zone, away from steep corner drop-offs
      const safeLeftT = Math.min(0.36, Math.max(0.1, (leftCurveEnd - xStart) / span * 0.65 + 0.06));
      const safeRightT = Math.max(0.64, Math.min(0.9, 1 - ((xEnd - rightCurveStart) / span * 0.65 + 0.06)));
      const sortedMounds = [...mounds].sort((a, b) => b.h - a.h);
      const idealDrips = span < 56 ? 1 : span < 120 ? 1 : span < 230 ? 2 : span < 440 ? 3 : span < 760 ? 4 : cfg.maxDrips;
      const dripCount = Math.min(cfg.maxDrips, Math.min(sortedMounds.length, Math.max(1, idealDrips)));
      const drips: Drip[] = [];
      for (let d = 0; d < dripCount; d++) {
        const m = sortedMounds[d];
        const windShift = (0.01 + rand() * 0.025) * (rand() < 0.7 ? 1 : -1);
        const tPos = Math.max(safeLeftT, Math.min(safeRightT, m.t + windShift));
        const depth = (cfg.dripMin + rand() * (cfg.dripMax - cfg.dripMin)) * narrowScale;
        const lobeW = Math.min(0.17, Math.max(0.02, (11 + rand() * 11) / span));
        const shoulderDir = rand() < 0.5 ? 1 : -1;
        drips.push({
          t: tPos,
          idx: 0,
          depth,
          lobeW,
          shoulderT: Math.max(safeLeftT, Math.min(safeRightT, tPos + shoulderDir * lobeW * 0.72)),
          shoulderDepth: depth * (0.38 + rand() * 0.22),
          shoulderW: lobeW * 0.82,
          x: xStart + tPos * span,
          y: 0,
          hasCrumb: span >= 64 && rand() < 0.68,
        });
      }

      const r1 = rand() * Math.PI * 2;
      const r2 = rand() * Math.PI * 2;
      const topPts: Point[] = [];
      const botPts: Point[] = [];
      const ridgePts: Point[] = [];
      const baseY: number[] = [];
      let minY = Infinity;
      let maxY = -Infinity;

      for (let i = 0; i <= steps; i++) {
        const x = xs[i];
        const t = (x - xStart) / span;
        const env = Math.pow(Math.sin(Math.PI * t), 0.4);
        const curve = sampleTopCurve(x, wBucket, clRadii);
        const yBase = curve.y + 0.75;
        const topSlopeScale = Math.pow(curve.cosSlope, 0.65);
        const lipSlopeScale = Math.pow(curve.cosSlope, 1.45);

        let topH = cfg.topBase * narrowScale * env;
        for (const m of mounds) {
          const dm = (t - m.t) / m.halfW;
          if (Math.abs(dm) < 3.0) topH += m.h * Math.exp(-dm * dm * 1.15);
        }
        topH += (0.55 * Math.sin(t * Math.PI * 11 + r1) + 0.35 * Math.cos(t * Math.PI * 19 + r2)) * env * narrowScale;
        topH = Math.max(0.75, topH * Math.min(1, env * 1.35) * topSlopeScale);
        const yTop = yBase - topH;

        const lipEnv = Math.pow(Math.sin(Math.PI * t), 0.55);
        let lipH = Math.max(0.65, cfg.lipBase * narrowScale * lipEnv * (0.68 + 0.32 * Math.sin(t * Math.PI * 7 + r2)));
        for (const drip of drips) {
          const dt = (t - drip.t) / drip.lobeW;
          if (Math.abs(dt) < 2.8) lipH += drip.depth * Math.exp(-Math.pow(Math.abs(dt), 2.35) * 1.15);
          const st = (t - drip.shoulderT) / drip.shoulderW;
          if (Math.abs(st) < 2.6) lipH += drip.shoulderDepth * Math.exp(-st * st * 1.35);
        }
        lipH += 0.4 * Math.sin(t * Math.PI * 15 + r1) * lipEnv * narrowScale;
        const yBot = yBase + Math.max(0.75, lipH * lipSlopeScale);

        if (yTop < minY) minY = yTop;
        if (yBot > maxY) maxY = yBot;
        baseY.push(yBase);
        topPts.push({ x, y: yTop });
        botPts.push({ x, y: yBot });
        ridgePts.push({ x, y: yBase - topH * 0.34 + 0.7 * topSlopeScale });
      }

      for (const drip of drips) {
        const idx = findNearestIndex(botPts, xStart + drip.t * span);
        drip.idx = idx;
        drip.x = botPts[idx].x;
        drip.y = botPts[idx].y;
      }

      const grainCount = Math.min(46, Math.max(10, Math.round(span / 20)));
      const grains: Grain[] = [];
      for (let g = 0; g < grainCount; g++) {
        const gx = xStart + (0.04 + rand() * 0.92) * span;
        const idx = findNearestIndex(topPts, gx);
        const tp = topPts[idx];
        const bp = botPts[idx];
        const frac = 0.14 + rand() * 0.66;
        const isSparkle = rand() < 0.22;
        grains.push({
          x: tp.x + (rand() - 0.5) * 4,
          y: tp.y + (bp.y - tp.y) * frac,
          r: isSparkle ? 0.65 + rand() * 0.85 : 1.1 + rand() * 2.1,
          sparkle: isSparkle,
          cool: !isSparkle && frac > 0.52,
          phase: rand() * Math.PI * 2,
        });
      }

      const prof: DriftProfile = {
        width: wBucket,
        path: buildSmoothPath(topPts, true, botPts),
        topPath: buildSmoothPath(topPts, false),
        botPath: buildSmoothPath(botPts, false),
        crestPath: buildSmoothPath(topPts, true, ridgePts),
        topPts,
        botPts,
        ridgePts,
        baseY,
        steps,
        minY,
        maxY,
        drips,
        grains,
        leftInset,
        rightInset,
        span,
      };
      profileCache.set(cacheKey, prof);
      return prof;
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cr = canvas!.getBoundingClientRect();
      const cw = cr.width > 0 ? cr.width : (document.documentElement.clientWidth || window.innerWidth);
      const ch = cr.height > 0 ? cr.height : (document.documentElement.clientHeight || window.innerHeight);
      viewW = Math.max(1, cw);
      viewH = Math.max(1, ch);
      canvasOriginX = cr.width > 0 ? cr.left : 0;
      canvasOriginY = cr.height > 0 ? cr.top : 0;
      const targetW = Math.max(1, Math.round(viewW * dpr));
      const targetH = Math.max(1, Math.round(viewH * dpr));
      if (canvas!.width !== targetW || canvas!.height !== targetH) {
        canvas!.width = targetW;
        canvas!.height = targetH;
      }
      ctx!.setTransform(canvas!.width / viewW, 0, 0, canvas!.height / viewH, 0, 0);
    }

    function seedSnow() {
      const w = viewW;
      const h = viewH;
      const count = Math.min(64, Math.max(30, Math.round(w / 24)));
      flakes = Array.from({ length: count }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.9 + depth * 2.1,
          vy: 15 + depth * 26,
          vx: -5 + Math.random() * 11,
          phase: Math.random() * Math.PI * 2,
          sway: 7 + (1 - depth) * 14,
          alpha: 0.22 + depth * 0.45,
          soft: depth > 0.55,
        };
      });
      clumps = [];
      puffs = [];
      nextShed = performance.now() + 450;
    }

    function seedNewYear() {
      const w = viewW;
      const h = viewH;
      const count = Math.min(44, Math.max(22, Math.round(w / 34)));
      const palette = ["245, 213, 140", "255, 241, 206", "214, 178, 255", "172, 216, 255"];
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 1.6,
        vy: -(10 + Math.random() * 18),
        phase: Math.random() * Math.PI * 2,
        sway: 6 + Math.random() * 10,
        alpha: 0.16 + Math.random() * 0.26,
        rgb: palette[Math.floor(Math.random() * palette.length)],
      }));
      bursts = [];
      nextBurst = performance.now() + 900;
    }

    function spawnBurst(w: number, h: number) {
      const palette = ["245, 213, 140", "255, 198, 168", "214, 178, 255", "168, 216, 255"];
      const rgb = palette[Math.floor(Math.random() * palette.length)];
      const cx = w * (0.2 + Math.random() * 0.68);
      const cy = h * (0.14 + Math.random() * 0.42);
      const spokes = 14 + Math.floor(Math.random() * 6);
      const maxR = 40 + Math.random() * 46;
      const sparks = Array.from({ length: spokes }, (_, i) => {
        const a = (Math.PI * 2 * i) / spokes + (Math.random() - 0.5) * 0.16;
        const spd = 0.78 + Math.random() * 0.32;
        return { dx: Math.cos(a) * spd, dy: Math.sin(a) * spd, r: 1.0 + Math.random() * 1.0 };
      });
      bursts.push({ cx, cy, rgb, maxR, sparks, age: 0, life: 2.3 + Math.random() * 0.7 });
    }

    function spawnShedClump(x: number, y: number, intensity = 1, heavy = false, pushVx = 0) {
      if (clumps.length > 260) return;
      clumps.push({
        x: x + (Math.random() - 0.5) * (heavy ? 6 : 3),
        y: y - (heavy ? 2 : 1),
        vx: pushVx + (Math.random() - 0.5) * (heavy ? 36 : 16),
        vy: (heavy ? 18 : 10) + Math.random() * (heavy ? 34 : 16),
        gravity: heavy ? 250 : 155,
        maxVy: heavy ? 195 : 118,
        r: (heavy ? 2.1 + Math.random() * 1.9 : 1.5 + Math.random() * 1.3) * Math.min(1.3, intensity),
        age: 0,
        life: (heavy ? 1.35 : 1.15) + Math.random() * 0.9,
        isChunk: true,
        canSplit: heavy,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 5.2,
        sway: (Math.random() - 0.5) * (heavy ? 24 : 18),
        phase: Math.random() * Math.PI * 2,
      });
      const dustCount = Math.round((2 + Math.random() * 3) * intensity);
      for (let i = 0; i < dustCount; i++) {
        clumps.push({
          x: x + (Math.random() - 0.5) * (heavy ? 16 : 9),
          y: y + (Math.random() - 0.5) * 4,
          vx: pushVx * 0.7 + (Math.random() - 0.5) * (heavy ? 48 : 26),
          vy: 6 + Math.random() * (heavy ? 32 : 20),
          gravity: heavy ? 105 : 58,
          maxVy: heavy ? 105 : 70,
          r: 0.8 + Math.random() * 1.1,
          age: 0,
          life: 0.75 + Math.random() * 0.85,
          isChunk: false,
          canSplit: false,
          rot: 0,
          vrot: 0,
          sway: (Math.random() - 0.5) * 26,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    function spawnPuff(x: number, y: number, size = 1) {
      if (puffs.length > 64) return;
      puffs.push({ x, y, r: 2.4 * size, maxR: (6.5 + Math.random() * 5.5) * size, age: 0, life: 0.38 + Math.random() * 0.2 });
    }

    function spawnAvalanche(rect: DOMRect, profile: DriftProfile) {
      const span = Math.max(20, profile.span);
      const pieces = Math.min(20, Math.max(11, Math.round(span / 18)));
      for (let i = 0; i < pieces; i++) {
        const frac = (i + 0.15 + Math.random() * 0.7) / pieces;
        const localX = profile.leftInset + frac * span;
        const idx = findNearestIndex(profile.topPts, localX);
        const by = profile.baseY[idx];
        const sx = rect.left + localX;
        const sy = rect.top + by + (Math.random() * 6 - 3);
        spawnShedClump(sx, sy, 1.05, true);
        if (i % 3 === 0) spawnPuff(sx, rect.top + by - 1, 1.35);
      }
    }

    function collectSurfaces(now: number): Surface[] {
      if (nodesDirty || now - lastNodeScan > 450) {
        cachedNodes = Array.from(document.querySelectorAll<HTMLElement>(SNOW_SELECTOR));
        nodesDirty = false;
        lastNodeScan = now;
      }
      const vw = viewW;
      const vh = viewH;
      const header = document.querySelector<HTMLElement>(".site-header");
      const headerRect = header ? header.getBoundingClientRect() : null;
      const marquee = document.querySelector<HTMLElement>(".marquee-viewport, .studio-filmstrip");
      const marqueeRect = marquee ? marquee.getBoundingClientRect() : null;
      const surfaces: Surface[] = [];

      for (let i = 0; i < cachedNodes.length; i++) {
        const el = cachedNodes[i];
        if (!el.isConnected || el.hidden || el.closest("[hidden], dialog")) continue;
        const boxEl = getSurfaceBox(el);
        const r = boxEl.getBoundingClientRect();
        if (r.width < 36 || r.height < 16) continue;
        if (r.right < canvasOriginX || r.left > canvasOriginX + vw || r.bottom < canvasOriginY - 16 || r.top > canvasOriginY + vh + 16) continue;

        let clip: ClipBox | null = null;
        if (el.classList.contains("site-header") || el.classList.contains("assistant-launcher")) {
          clip = null;
        } else {
          if (headerRect) {
            clip = { left: canvasOriginX, top: headerRect.bottom, right: canvasOriginX + vw, bottom: canvasOriginY + vh };
          }
          if (marquee && marquee.contains(el) && marqueeRect) {
            const topBound = Math.max(clip ? clip.top : canvasOriginY, marqueeRect.top - 16);
            clip = {
              left: Math.max(clip ? clip.left : canvasOriginX, marqueeRect.left),
              top: topBound,
              right: Math.min(clip ? clip.right : canvasOriginX + vw, marqueeRect.right),
              bottom: Math.min(clip ? clip.bottom : canvasOriginY + vh, marqueeRect.bottom),
            };
          }
        }
        if (clip && (r.right <= clip.left + 8 || r.left >= clip.right - 8 || r.top + 20 <= clip.top || r.top - 14 >= clip.bottom)) {
          continue;
        }

        const tier = getSurfaceTier(el);
        const seed = getSurfaceSeed(el, i);
        const radii = getSurfaceRadii(el, r);
        const profile = getDriftProfile(r.width, tier, seed, radii);
        const stableKey = getStableKey(el, i);
        surfaces.push({ el, rect: r, tier, profile, clip, stableKey });
      }
      lastSurfaces = surfaces;
      return surfaces;
    }

    function renderSnowSlice(
      profile: DriftProfile,
      path: Path2D,
      topPath: Path2D,
      botPath: Path2D,
      crestPath: Path2D,
      xMin: number,
      xMax: number,
      now: number,
      isLight: boolean
    ) {
      const grad = ctx!.createLinearGradient(0, profile.minY, 0, profile.maxY);
      grad.addColorStop(0.0, "#ffffff");
      grad.addColorStop(0.45, "#f5faff");
      grad.addColorStop(0.78, "#e3f1fa");
      grad.addColorStop(1.0, "#cde1f0");

      ctx!.shadowColor = isLight ? "rgba(20, 46, 38, 0.28)" : "rgba(2, 10, 8, 0.62)";
      ctx!.shadowBlur = isLight ? 4.5 : 5.5;
      ctx!.shadowOffsetX = 0;
      ctx!.shadowOffsetY = 3;
      ctx!.fillStyle = grad;
      ctx!.fill(path);

      ctx!.shadowColor = "transparent";
      ctx!.shadowBlur = 0;
      ctx!.shadowOffsetY = 0;

      ctx!.save();
      ctx!.clip(path);

      ctx!.fillStyle = "rgba(255, 255, 255, 0.48)";
      ctx!.fill(crestPath);

      ctx!.save();
      ctx!.translate(0, -1.6);
      ctx!.strokeStyle = "rgba(146, 184, 212, 0.42)";
      ctx!.lineWidth = 5.2;
      ctx!.lineCap = "round";
      ctx!.lineJoin = "round";
      ctx!.stroke(botPath);
      ctx!.restore();

      ctx!.save();
      ctx!.translate(0, -0.65);
      ctx!.strokeStyle = "rgba(104, 144, 174, 0.5)";
      ctx!.lineWidth = 2.2;
      ctx!.lineCap = "round";
      ctx!.lineJoin = "round";
      ctx!.stroke(botPath);
      ctx!.restore();

      ctx!.save();
      ctx!.translate(0, 0.85);
      ctx!.strokeStyle = "rgba(255, 255, 255, 0.96)";
      ctx!.lineWidth = 1.4;
      ctx!.lineCap = "round";
      ctx!.lineJoin = "round";
      ctx!.stroke(topPath);
      ctx!.restore();

      for (const g of profile.grains) {
        if (g.x < xMin || g.x > xMax) continue;
        if (g.sparkle) {
          const tw = 0.45 + 0.55 * Math.sin(now * 0.0032 + g.phase);
          ctx!.fillStyle = `rgba(255, 255, 255, ${(0.55 + 0.45 * tw).toFixed(2)})`;
          ctx!.beginPath();
          ctx!.arc(g.x, g.y, g.r * (0.8 + 0.4 * tw), 0, Math.PI * 2);
          ctx!.fill();
        } else {
          ctx!.fillStyle = g.cool ? "rgba(150, 186, 212, 0.18)" : "rgba(255, 255, 255, 0.32)";
          ctx!.beginPath();
          ctx!.arc(g.x, g.y, g.r, 0, Math.PI * 2);
          ctx!.fill();
        }
      }
      ctx!.restore();
    }

    function drawSnowbank(s: Surface, now: number, isLight: boolean) {
      const { rect, profile, clip, stableKey } = s;
      const entry = stableKey ? surfaceState.get(stableKey) : null;
      const segs = entry && entry.segs.length === profile.topPts.length ? entry.segs : null;
      const isIntact = !entry || entry.intact || !segs;
      const jitterX = entry && entry.jitterUntil > now
        ? Math.sin(now * 0.085) * entry.jitterAmp * ((entry.jitterUntil - now) / 180)
        : 0;

      ctx!.save();
      if (clip) {
        ctx!.beginPath();
        ctx!.rect(
          clip.left - canvasOriginX,
          clip.top - canvasOriginY,
          Math.max(0, clip.right - clip.left),
          Math.max(0, clip.bottom - clip.top)
        );
        ctx!.clip();
      }
      ctx!.translate(rect.left - canvasOriginX + jitterX, rect.top - canvasOriginY);
      if (profile.width > 0 && Math.abs(rect.width - profile.width) > 0.15) {
        ctx!.scale(rect.width / profile.width, 1);
      }

      if (isIntact) {
        renderSnowSlice(profile, profile.path, profile.topPath, profile.botPath, profile.crestPath, -Infinity, Infinity, now, isLight);
      } else {
        const n = segs.length;
        let i = 0;
        while (i < n) {
          while (i < n && segs[i] <= 0.05) i++;
          if (i >= n) break;
          const start = i;
          while (i < n && segs[i] > 0.05) i++;
          const end = i - 1;
          if (end - start < 1) continue;

          const topSlice: Point[] = [];
          const botSlice: Point[] = [];
          const ridgeSlice: Point[] = [];
          if (start > 0) {
            const bStart = profile.baseY[start];
            const sx = profile.topPts[start].x - 1.8;
            topSlice.push({ x: sx, y: bStart - 0.35 });
            botSlice.push({ x: sx, y: bStart + 0.65 });
            ridgeSlice.push({ x: sx, y: bStart + 0.1 });
          }
          for (let k = start; k <= end; k++) {
            const f = segs[k];
            const b = profile.baseY[k];
            const tp = profile.topPts[k];
            const bp = profile.botPts[k];
            const rp = profile.ridgePts[k];
            topSlice.push({ x: tp.x, y: b + (tp.y - b) * f });
            botSlice.push({ x: bp.x, y: b + (bp.y - b) * f });
            ridgeSlice.push({ x: rp.x, y: b + (rp.y - b) * f });
          }
          if (end < n - 1) {
            const bEnd = profile.baseY[end];
            const ex = profile.topPts[end].x + 1.8;
            topSlice.push({ x: ex, y: bEnd - 0.35 });
            botSlice.push({ x: ex, y: bEnd + 0.65 });
            ridgeSlice.push({ x: ex, y: bEnd + 0.1 });
          }
          const slicePath = buildSmoothPath(topSlice, true, botSlice);
          const sliceTop = buildSmoothPath(topSlice, false);
          const sliceBot = buildSmoothPath(botSlice, false);
          const sliceCrest = buildSmoothPath(topSlice, true, ridgeSlice);
          renderSnowSlice(profile, slicePath, sliceTop, sliceBot, sliceCrest, profile.topPts[start].x, profile.topPts[end].x, now, isLight);
        }
      }

      for (let d = 0; d < profile.drips.length; d++) {
        const drip = profile.drips[d];
        const dripDepth = drip.y - profile.baseY[drip.idx];
        if (!drip.hasCrumb || dripDepth < 7.5) continue;
        if (segs && segs[drip.idx] < 0.6) continue;
        const dropGap = 3.0 + (d % 2) * 2.4;
        const br = 1.45 + (d % 2) * 0.4;
        const cx = drip.x;
        const cy = drip.y + dropGap;
        ctx!.save();
        ctx!.shadowColor = isLight ? "rgba(20, 46, 38, 0.25)" : "rgba(2, 10, 8, 0.52)";
        ctx!.shadowBlur = 3;
        ctx!.shadowOffsetY = 1.5;
        const bg = ctx!.createRadialGradient(cx - 0.5, cy - 0.5, 0.2, cx, cy, br * 1.4);
        bg.addColorStop(0, "#ffffff");
        bg.addColorStop(0.65, "#e2f0f9");
        bg.addColorStop(1, "#9abbd3");
        ctx!.fillStyle = bg;
        ctx!.beginPath();
        ctx!.arc(cx, cy, br, 0, Math.PI * 2);
        ctx!.arc(cx + br * 0.72, cy + 0.5, br * 0.62, 0, Math.PI * 2);
        ctx!.arc(cx - br * 0.65, cy - 0.35, br * 0.54, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.restore();
      }
      ctx!.restore();
    }

    function breakSnowRegion(
      key: string,
      rect: DOMRect,
      profile: DriftProfile,
      localX: number,
      radiusPx: number,
      pushVx = 0
    ): boolean {
      if (!key) return false;
      const now = performance.now();
      const entry = ensureSegEntry(key, profile.topPts.length);
      if (!entry) return false;
      const segs = entry.segs;
      const segAt = entry.segAt;
      let brokeCount = 0;
      let chunkSpawned = 0;

      for (let i = 0; i < profile.topPts.length; i++) {
        const px = profile.topPts[i].x;
        const dist = Math.abs(px - localX);
        if (dist > radiusPx) continue;
        const cur = segs[i];
        if (cur <= 0.12) continue;

        const norm = dist / radiusPx;
        if (norm < 0.68) {
          segs[i] = 0;
        } else {
          const shoulder = ((norm - 0.68) / 0.32) * (0.38 + Math.random() * 0.42);
          segs[i] = Math.min(cur, shoulder);
        }
        segAt[i] = now;
        entry.intact = false;
        brokeCount++;

        if (chunkSpawned < 6 && (brokeCount === 1 || brokeCount % 2 === 1)) {
          const b = profile.baseY[i];
          const sy = rect.top + b + ((profile.topPts[i].y - b) + (profile.botPts[i].y - b)) * 0.35 * cur;
          spawnShedClump(rect.left + px, sy, 1.0, true, pushVx);
          chunkSpawned++;
        }
      }

      if (brokeCount > 0) {
        const clampedX = Math.max(profile.leftInset, Math.min(rect.width - profile.rightInset, localX));
        const hitIdx = findNearestIndex(profile.topPts, clampedX);
        spawnPuff(rect.left + clampedX, rect.top + profile.baseY[hitIdx], 1.25);
        entry.jitterUntil = now + 135;
        entry.jitterAmp = 1.25;
        return true;
      }
      return false;
    }

    function disturbSurface(el: HTMLElement | null, mode: "card" | "type" | "jolt", focusX?: number) {
      if (season !== "christmas" || motion.matches || !el) return;
      const target = el.matches(SNOW_SELECTOR) ? el : el.closest<HTMLElement>(SNOW_SELECTOR);
      if (!target || target.closest("dialog")) return;
      const r = getSurfaceBox(target).getBoundingClientRect();
      if (r.width < 36) return;
      const now = performance.now();
      const key = getStableKey(target);
      const prof = getDriftProfile(r.width, getSurfaceTier(target), getSurfaceSeed(target, 0), getSurfaceRadii(target, r));
      const entry = ensureSegEntry(key, prof.topPts.length);
      if (!entry) return;

      if (mode === "card") {
        let avg = 0;
        for (let i = 0; i < entry.segs.length; i++) avg += entry.segs[i];
        avg /= entry.segs.length;
        if (avg > 0.08) spawnAvalanche(r, prof);
        entry.segs.fill(0);
        entry.segAt.fill(now);
        entry.intact = false;
        entry.jitterUntil = 0;
        return;
      }

      if (mode === "type") {
        const localX = Number.isFinite(focusX) ? (focusX! - r.left) : r.width * (0.2 + Math.random() * 0.6);
        const broke = breakSnowRegion(key, r, prof, localX, 24, 0);
        if (!broke) {
          const intactIndices: number[] = [];
          for (let i = 0; i < entry.segs.length; i++) if (entry.segs[i] > 0.25) intactIndices.push(i);
          if (intactIndices.length) {
            const pickIdx = intactIndices[Math.floor(Math.random() * intactIndices.length)];
            breakSnowRegion(key, r, prof, prof.topPts[pickIdx].x, 18, 0);
          } else {
            spawnShedClump(r.left + Math.max(8, Math.min(r.width - 8, localX)), r.top + 2, 0.55, false);
          }
        }
        return;
      }

      const drips = prof.drips;
      if (drips.length) {
        const drip = drips[Math.floor(Math.random() * drips.length)];
        breakSnowRegion(key, r, prof, drip.x, 18, 0);
      }
    }

    function renderStaticSnow() {
      if (season !== "christmas") return;
      resize();
      const isLight = document.documentElement.dataset.theme === "light";
      ctx!.clearRect(0, 0, viewW, viewH);
      const now = performance.now();
      const surfaces = collectSurfaces(now);
      for (const s of surfaces) drawSnowbank(s, now, isLight);
    }

    function stopCanvas() {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      last = 0;
      ctx!.clearRect(0, 0, viewW, viewH);
    }

    function draw(now: number) {
      raf = 0;
      if (document.hidden) return;
      if (motion.matches) {
        if (season === "christmas") renderStaticSnow();
        return;
      }
      resize();
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      const w = viewW;
      const h = viewH;
      const isLight = document.documentElement.dataset.theme === "light";
      ctx!.clearRect(0, 0, w, h);

      if (season === "christmas") {
        for (const [k, entry] of surfaceState) {
          if (entry.intact) {
            if (entry.jitterUntil <= now) surfaceState.delete(k);
            continue;
          }
          let allFull = true;
          const segs = entry.segs;
          const segAt = entry.segAt;
          for (let i = 0; i < segs.length; i++) {
            if (segs[i] < 1) {
              if (now - segAt[i] > 4800) segs[i] = Math.min(1, segs[i] + dt * 0.042);
              if (segs[i] < 0.995) allFull = false;
            }
          }
          if (allFull) {
            entry.intact = true;
            if (entry.jitterUntil <= now) surfaceState.delete(k);
          }
        }

        const surfaces = collectSurfaces(now);
        for (const s of surfaces) drawSnowbank(s, now, isLight);

        if (now >= nextShed && surfaces.length) {
          const pick = surfaces[Math.floor(Math.random() * surfaces.length)];
          const entry = pick.stableKey ? surfaceState.get(pick.stableKey) : null;
          const drips = pick.profile.drips;
          if (drips.length) {
            const drip = drips[Math.floor(Math.random() * drips.length)];
            const idx = drip.idx;
            const segVal = entry && entry.segs.length === pick.profile.topPts.length ? entry.segs[idx] : 1;
            const b = pick.profile.baseY[idx];
            if (segVal > 0.55) spawnShedClump(pick.rect.left + drip.x, pick.rect.top + b + (drip.y - b) * segVal, 0.85, false);
          }
          nextShed = now + 900 + Math.random() * 1100;
        }

        for (let i = clumps.length - 1; i >= 0; i--) {
          const c = clumps[i];
          c.age += dt;
          if (c.age >= c.life || c.y > h + 14) {
            clumps.splice(i, 1);
            continue;
          }
          c.vy = Math.min(c.maxVy, c.vy + c.gravity * dt);
          c.x += (c.vx + Math.sin(now * 0.004 + c.phase) * c.sway) * dt;
          c.y += c.vy * dt;
          c.rot += c.vrot * dt;

          if (c.isChunk && c.age > 0.16) {
            let landed = false;
            for (const s of surfaces) {
              const localX = c.x - s.rect.left;
              if (localX > s.profile.leftInset && localX < s.rect.width - s.profile.rightInset) {
                const hitIdx = findNearestIndex(s.profile.topPts, localX);
                const surfY = s.rect.top + s.profile.baseY[hitIdx];
                if (c.y >= surfY - 7 && c.y <= surfY + 3) {
                  spawnPuff(c.x, surfY - 3, c.canSplit ? 1.15 : 0.85);
                  if (c.canSplit && clumps.length < 200) {
                    for (let b = 0; b < 3; b++) {
                      clumps.push({
                        x: c.x + (Math.random() - 0.5) * 6,
                        y: surfY - 2,
                        vx: (Math.random() - 0.5) * 58,
                        vy: -(18 + Math.random() * 28),
                        gravity: 170,
                        maxVy: 110,
                        r: 0.9 + Math.random() * 0.9,
                        age: 0,
                        life: 0.45 + Math.random() * 0.35,
                        isChunk: false,
                        canSplit: false,
                        rot: 0,
                        vrot: 0,
                        sway: 10,
                        phase: Math.random() * Math.PI * 2,
                      });
                    }
                  }
                  landed = true;
                  break;
                }
              }
            }
            if (landed) {
              clumps.splice(i, 1);
              continue;
            }
          }

          const t = c.age / c.life;
          const alpha = t < 0.74 ? 1 : (1 - t) / 0.26;
          ctx!.save();
          ctx!.globalAlpha = Math.max(0, alpha * (c.isChunk ? 0.96 : 0.76));
          if (c.isChunk) {
            ctx!.translate(c.x, c.y);
            ctx!.rotate(c.rot);
            ctx!.shadowColor = isLight ? "rgba(20, 46, 38, 0.24)" : "rgba(2, 10, 8, 0.45)";
            ctx!.shadowBlur = 3;
            ctx!.shadowOffsetY = 1.2;
            const rad = c.r * (0.72 + 0.28 * (1 - t));
            const cg = ctx!.createRadialGradient(-rad * 0.3, -rad * 0.3, 0.2, 0, 0, rad * 1.55);
            cg.addColorStop(0, "#ffffff");
            cg.addColorStop(0.65, "#e3f1fa");
            cg.addColorStop(1, "#98bcd4");
            ctx!.fillStyle = cg;
            ctx!.beginPath();
            ctx!.arc(0, 0, rad, 0, Math.PI * 2);
            ctx!.arc(rad * 0.74, rad * 0.28, rad * 0.66, 0, Math.PI * 2);
            ctx!.arc(-rad * 0.62, -rad * 0.24, rad * 0.56, 0, Math.PI * 2);
            ctx!.fill();
          } else {
            ctx!.fillStyle = isLight ? "#c6dced" : "#eff8fd";
            ctx!.beginPath();
            ctx!.arc(c.x, c.y, c.r * (0.65 + 0.35 * (1 - t)), 0, Math.PI * 2);
            ctx!.fill();
          }
          ctx!.restore();
        }

        for (let i = puffs.length - 1; i >= 0; i--) {
          const p = puffs[i];
          p.age += dt;
          if (p.age >= p.life) {
            puffs.splice(i, 1);
            continue;
          }
          const t = p.age / p.life;
          const rad = p.r + (p.maxR - p.r) * (1 - Math.pow(1 - t, 2));
          ctx!.fillStyle = `rgba(244, 251, 255, ${(0.36 * (1 - t)).toFixed(3)})`;
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, rad, 0, Math.PI * 2);
          ctx!.fill();
        }

        for (const f of flakes) {
          const prevY = f.y;
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(now * 0.00075 + f.phase) * f.sway) * dt;
          let landed = false;
          if (f.soft && prevY < f.y) {
            for (const s of surfaces) {
              const localX = f.x - s.rect.left;
              if (localX > s.profile.leftInset && localX < s.rect.width - s.profile.rightInset) {
                const idx = findNearestIndex(s.profile.topPts, localX);
                const surfY = s.rect.top + s.profile.baseY[idx];
                if (prevY <= surfY - 5 && f.y >= surfY - 5) {
                  if (Math.random() < 0.32) {
                    spawnPuff(f.x, surfY - 5, 0.6);
                    const e = surfaceState.get(s.stableKey);
                    if (e && !e.intact && e.segs.length === s.profile.topPts.length) {
                      for (let k = Math.max(0, idx - 1); k <= Math.min(e.segs.length - 1, idx + 1); k++) {
                        if (e.segs[k] < 1 && now - e.segAt[k] > 2200) e.segs[k] = Math.min(1, e.segs[k] + 0.08);
                      }
                    }
                    f.y = -6;
                    f.x = Math.random() * w;
                    landed = true;
                  }
                  break;
                }
              }
            }
          }
          if (landed) continue;
          if (f.y > h + 6) {
            f.y = -6;
            f.x = Math.random() * w;
          }
          if (f.x < -8) f.x = w + 8;
          if (f.x > w + 8) f.x = -8;
          ctx!.beginPath();
          ctx!.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx!.fillStyle = isLight
            ? `rgba(148, 184, 208, ${(f.alpha * 0.8).toFixed(2)})`
            : `rgba(242, 249, 253, ${f.alpha.toFixed(2)})`;
          ctx!.fill();
        }
      } else if (season === "newyear") {
        for (const m of motes) {
          m.y += m.vy * dt;
          m.x += Math.sin(now * 0.0009 + m.phase) * m.sway * dt;
          if (m.y < -8) {
            m.y = h + 8;
            m.x = Math.random() * w;
          }
          if (m.x < -8) m.x = w + 8;
          if (m.x > w + 8) m.x = -8;
          const twinkle = 0.62 + 0.38 * Math.sin(now * 0.0026 + m.phase);
          ctx!.beginPath();
          ctx!.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx!.fillStyle = `rgba(${m.rgb}, ${(m.alpha * twinkle * (isLight ? 0.85 : 1)).toFixed(2)})`;
          ctx!.fill();
        }
        if (now >= nextBurst && bursts.length < 2) {
          spawnBurst(w, h);
          nextBurst = now + 3200 + Math.random() * 2400;
        }
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.age += dt;
          if (b.age >= b.life) {
            bursts.splice(i, 1);
            continue;
          }
          const t = b.age / b.life;
          const ease = 1 - Math.pow(1 - t, 3);
          const fade = t < 0.18 ? t / 0.18 : 1 - (t - 0.18) / 0.82;
          const dist = b.maxR * ease;
          const gravity = 16 * t * t;
          for (const s of b.sparks) {
            const sx = b.cx + s.dx * dist;
            const sy = b.cy + s.dy * dist + gravity;
            ctx!.beginPath();
            ctx!.arc(sx, sy, s.r * (0.55 + 0.45 * fade), 0, Math.PI * 2);
            ctx!.fillStyle = `rgba(${b.rgb}, ${(0.38 * fade).toFixed(2)})`;
            ctx!.fill();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    }

    function syncCanvas() {
      if (document.hidden) {
        stopCanvas();
        return;
      }
      resize();
      if (motion.matches) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        if (season === "christmas") renderStaticSnow();
        else stopCanvas();
        return;
      }
      if (season === "christmas" && !flakes.length) seedSnow();
      if (season === "newyear" && !motes.length) seedNewYear();
      if (!raf) raf = requestAnimationFrame(draw);
    }

    let lastPtrX = 0;
    let lastPtrY = 0;
    let lastPtrT = 0;
    function handleSnowTouch(clientX: number, clientY: number, isClick: boolean) {
      if (season !== "christmas" || motion.matches) return;
      const now = performance.now();
      const dt = Math.max(8, now - lastPtrT);
      const vx = lastPtrT && dt < 160 ? Math.max(-90, Math.min(90, ((clientX - lastPtrX) / dt) * 260)) : 0;
      const speed = Math.hypot(clientX - lastPtrX, clientY - lastPtrY);
      if (!isClick && now - lastPtrT < 24 && speed < 5) return;
      lastPtrX = clientX;
      lastPtrY = clientY;
      lastPtrT = now;

      const radius = isClick ? 26 : Math.min(28, 16 + speed * 0.25);
      for (let i = lastSurfaces.length - 1; i >= 0; i--) {
        const s = lastSurfaces[i];
        const { rect, profile, clip, stableKey } = s;
        if (clip && (clientX < clip.left || clientX > clip.right || clientY < clip.top || clientY > clip.bottom)) continue;
        const localX = clientX - rect.left;
        if (localX < profile.leftInset - 6 || localX > rect.width - profile.rightInset + 6) continue;
        if (clientY < rect.top + profile.minY - 6 || clientY > rect.top + profile.maxY + 6) continue;
        const hitIdx = findNearestIndex(profile.topPts, localX);
        const localY = clientY - rect.top;
        if (localY < profile.topPts[hitIdx].y - 6 || localY > profile.botPts[hitIdx].y + 6) continue;
        breakSnowRegion(stableKey, rect, profile, localX, radius, vx * 0.22);
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (season === "christmas") handleSnowTouch(e.clientX, e.clientY, false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (season !== "christmas") return;
      handleSnowTouch(e.clientX, e.clientY, true);
      const target = e.target as HTMLElement | null;
      const sel = target?.closest<HTMLSelectElement>("select");
      if (sel && !sel.closest("dialog")) {
        disturbSurface(sel, "type", e.clientX || sel.getBoundingClientRect().left + sel.getBoundingClientRect().width * 0.5);
      }
    };
    const onInput = (e: Event) => {
      if (season !== "christmas") return;
      const target = e.target as HTMLInputElement | HTMLTextAreaElement | null;
      if (!target?.matches?.(TEXT_INPUT_SELECTOR) || target.closest("dialog")) return;
      const rect = target.getBoundingClientRect();
      const caretX = estimateCaretX(target, rect);
      disturbSurface(target, "type", caretX);
      const panel = target.closest<HTMLElement>(".contact-project-panel");
      if (panel) {
        const panelRect = panel.getBoundingClientRect();
        spawnShedClump(Math.max(panelRect.left + 14, Math.min(panelRect.right - 14, caretX)), panelRect.top + 6, 0.7, false);
      }
    };
    const onChange = (e: Event) => {
      if (season !== "christmas") return;
      const target = e.target as HTMLElement | null;
      if (target?.matches?.("select") && !target.closest("dialog")) {
        disturbSurface(target, "type");
      }
    };
    const onScroll = () => {
      if (motion.matches && season === "christmas") renderStaticSnow();
    };
    const onResize = () => {
      profileCache.clear();
      nodesDirty = true;
      resize();
      if (season === "christmas") {
        if (motion.matches) renderStaticSnow();
        else seedSnow();
      } else if (season === "newyear" && !motion.matches) {
        seedNewYear();
      }
    };

    const observer = typeof MutationObserver !== "undefined"
      ? new MutationObserver(() => {
          nodesDirty = true;
          if (motion.matches && season === "christmas") renderStaticSnow();
        })
      : null;
    observer?.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });

    const resizeObserver = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          resize();
          if (motion.matches && season === "christmas") renderStaticSnow();
        })
      : null;
    resizeObserver?.observe(canvas);

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
    document.addEventListener("input", onInput, { capture: true, passive: true });
    document.addEventListener("change", onChange, { capture: true, passive: true });
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    document.addEventListener("visibilitychange", syncCanvas);
    window.addEventListener("resize", onResize);
    motion.addEventListener("change", syncCanvas);

    syncCanvas();

    return () => {
      stopCanvas();
      observer?.disconnect();
      resizeObserver?.disconnect();
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerdown", onPointerDown, { capture: true });
      document.removeEventListener("input", onInput, { capture: true });
      document.removeEventListener("change", onChange, { capture: true });
      document.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("visibilitychange", syncCanvas);
      window.removeEventListener("resize", onResize);
      motion.removeEventListener("change", syncCanvas);
    };
  }, [season]);

  return <canvas ref={canvasRef} className="seasonal-canvas" aria-hidden="true" />;
}
