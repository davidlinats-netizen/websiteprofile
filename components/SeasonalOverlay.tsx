"use client";

import { useEffect, useRef } from "react";

interface ChampagneMote {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  sway: number;
  alpha: number;
  bokeh: boolean;
  paletteIndex: number;
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  trail: { x: number; y: number }[];
  paletteIndex: number;
  style: "willow" | "chrysanthemum" | "crown";
}

interface FireworkSpark {
  x: number;
  y: number;
  trail: { x: number; y: number }[];
  vx: number;
  vy: number;
  r: number;
  drag: number;
  gravity: number;
  age: number;
  life: number;
  paletteIndex: number;
  twinkle: boolean;
  phase: number;
}

interface FlashGlow {
  x: number;
  y: number;
  r: number;
  age: number;
  life: number;
  paletteIndex: number;
}

const DARK_PALETTE = [
  "248, 216, 134", // 24k champagne gold
  "255, 246, 218", // warm ivory starlight
  "255, 196, 148", // rose champagne
  "206, 184, 255", // celestial lilac
  "174, 222, 255", // midnight diamond blue
];

const LIGHT_PALETTE = [
  "186, 128, 20",  // burnished brass gold
  "152, 98, 14",   // antique bronze
  "194, 102, 74",  // warm rose copper
  "106, 76, 184",  // royal violet
  "60, 112, 178",  // sapphire glint
];

export function SeasonalOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;
    let viewW = 1;
    let viewH = 1;
    let nextLaunch = 0;
    let motes: ChampagneMote[] = [];
    let rockets: FireworkRocket[] = [];
    let sparks: FireworkSpark[] = [];
    let flashes: FlashGlow[] = [];

    function getPalette(): string[] {
      return document.documentElement.dataset.theme === "light" ? LIGHT_PALETTE : DARK_PALETTE;
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cr = canvas!.getBoundingClientRect();
      const cw = cr.width > 0 ? cr.width : (document.documentElement.clientWidth || window.innerWidth);
      const ch = cr.height > 0 ? cr.height : (document.documentElement.clientHeight || window.innerHeight);
      viewW = Math.max(1, cw);
      viewH = Math.max(1, ch);
      const targetW = Math.max(1, Math.round(viewW * dpr));
      const targetH = Math.max(1, Math.round(viewH * dpr));
      if (canvas!.width !== targetW || canvas!.height !== targetH) {
        canvas!.width = targetW;
        canvas!.height = targetH;
      }
      ctx!.setTransform(canvas!.width / viewW, 0, 0, canvas!.height / viewH, 0, 0);
    }

    function seedMotes() {
      const count = Math.min(54, Math.max(26, Math.round(viewW / 28)));
      motes = Array.from({ length: count }, (_, idx) => {
        const bokeh = idx % 6 === 0;
        return {
          x: Math.random() * viewW,
          y: Math.random() * viewH,
          r: bokeh ? 2.6 + Math.random() * 2.4 : 0.75 + Math.random() * 1.45,
          vy: -(8 + Math.random() * 15),
          phase: Math.random() * Math.PI * 2,
          sway: 5 + Math.random() * 10,
          alpha: bokeh ? 0.11 + Math.random() * 0.12 : 0.2 + Math.random() * 0.34,
          bokeh,
          paletteIndex: Math.floor(Math.random() * DARK_PALETTE.length),
        };
      });
    }

    function detonate(x: number, y: number, paletteIndex: number, style: FireworkRocket["style"], scale = 1) {
      if (sparks.length > 360) return;
      flashes.push({
        x,
        y,
        r: (78 + Math.random() * 44) * scale,
        age: 0,
        life: 0.55,
        paletteIndex,
      });

      const secondaryIdx = (paletteIndex + 1 + Math.floor(Math.random() * 2)) % DARK_PALETTE.length;
      const outerCount = style === "willow" ? 32 : style === "crown" ? 28 : 36;

      for (let i = 0; i < outerCount; i++) {
        const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.11;
        const speed = (style === "willow" ? 96 + Math.random() * 64 : 112 + Math.random() * 72) * scale;
        sparks.push({
          x,
          y,
          trail: [{ x, y }],
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: style === "willow" ? 1.55 + Math.random() * 0.8 : 1.35 + Math.random() * 0.85,
          drag: style === "willow" ? 0.96 : 0.946,
          gravity: style === "willow" ? 68 : 42,
          age: 0,
          life: style === "willow" ? 1.85 + Math.random() * 0.65 : 1.35 + Math.random() * 0.55,
          paletteIndex: i % 5 === 0 ? secondaryIdx : paletteIndex,
          twinkle: style === "willow" || i % 3 === 0,
          phase: Math.random() * Math.PI * 2,
        });
      }

      if (style === "crown" || style === "chrysanthemum") {
        const innerCount = style === "crown" ? 16 : 14;
        for (let i = 0; i < innerCount; i++) {
          const angle = (Math.PI * 2 * i) / innerCount + Math.random() * 0.18;
          const speed = (48 + Math.random() * 34) * scale;
          sparks.push({
            x,
            y,
            trail: [{ x, y }],
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            r: 1.15 + Math.random() * 0.65,
            drag: 0.935,
            gravity: 28,
            age: 0,
            life: 1.0 + Math.random() * 0.45,
            paletteIndex: secondaryIdx,
            twinkle: true,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    }

    function launchRocket(preferredX?: number, preferredTargetY?: number, styleOverride?: FireworkRocket["style"]) {
      if (rockets.length >= 4) return;
      const styles: FireworkRocket["style"][] = ["willow", "chrysanthemum", "crown"];
      const x = preferredX ?? viewW * (0.14 + Math.random() * 0.72);
      const targetY = preferredTargetY ?? viewH * (0.14 + Math.random() * 0.24);
      const startY = Math.min(viewH * 0.9, targetY + Math.max(190, viewH * 0.36));
      const travel = Math.max(140, startY - targetY);
      const speed = Math.sqrt(2 * 140 * travel) * 1.05;
      rockets.push({
        x,
        y: startY,
        vx: (Math.random() - 0.5) * 24,
        vy: -Math.max(250, Math.min(450, speed)),
        targetY,
        trail: [],
        paletteIndex: Math.random() < 0.58 ? 0 : Math.floor(Math.random() * DARK_PALETTE.length),
        style: styleOverride ?? styles[Math.floor(Math.random() * styles.length)],
      });
    }

    function triggerSalvo() {
      if (motion.matches || document.hidden) return;
      const scale = viewW < 640 ? 0.78 : 1.08;
      detonate(viewW * 0.22, viewH * 0.22, 0, "willow", scale);
      detonate(viewW * 0.48, viewH * 0.17, 3, "chrysanthemum", scale * 0.94);
      launchRocket(viewW * 0.76, viewH * 0.22, "crown");
      nextLaunch = performance.now() + 3400;
    }

    function renderStaticStarlight() {
      resize();
      const palette = getPalette();
      const isLight = document.documentElement.dataset.theme === "light";
      ctx!.clearRect(0, 0, viewW, viewH);
      if (!motes.length) seedMotes();
      for (const m of motes) {
        const rgb = palette[m.paletteIndex % palette.length];
        ctx!.beginPath();
        ctx!.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(${rgb}, ${(m.alpha * (isLight ? 0.6 : 0.85)).toFixed(3)})`;
        ctx!.fill();
      }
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
        renderStaticStarlight();
        return;
      }
      resize();
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      const isLight = document.documentElement.dataset.theme === "light";
      const palette = getPalette();
      ctx!.clearRect(0, 0, viewW, viewH);

      // 1. Rising champagne effervescence & starlight dust
      for (const m of motes) {
        m.y += m.vy * dt;
        m.x += Math.sin(now * 0.00085 + m.phase) * m.sway * dt;
        if (m.y < -12) {
          m.y = viewH + 12;
          m.x = Math.random() * viewW;
        }
        if (m.x < -12) m.x = viewW + 12;
        if (m.x > viewW + 12) m.x = -12;

        const twinkle = 0.58 + 0.42 * Math.sin(now * 0.0024 + m.phase);
        const rgb = palette[m.paletteIndex % palette.length];
        const a = m.alpha * twinkle * (isLight ? 0.78 : 1);

        if (m.bokeh) {
          const g = ctx!.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.5);
          g.addColorStop(0, `rgba(${rgb}, ${(a * 0.95).toFixed(3)})`);
          g.addColorStop(0.5, `rgba(${rgb}, ${(a * 0.35).toFixed(3)})`);
          g.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx!.fillStyle = g;
          ctx!.beginPath();
          ctx!.arc(m.x, m.y, m.r * 2.5, 0, Math.PI * 2);
          ctx!.fill();
        } else {
          ctx!.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
          ctx!.beginPath();
          ctx!.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      // 2. Scheduled ambient firework launches
      if (now >= nextLaunch && rockets.length < 2 && sparks.length < 180) {
        launchRocket();
        nextLaunch = now + 2800 + Math.random() * 2200;
      }

      // 3. Ascending golden comet rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const rk = rockets[i];
        rk.trail.push({ x: rk.x, y: rk.y });
        if (rk.trail.length > 12) rk.trail.shift();

        rk.vy += 140 * dt;
        rk.x += rk.vx * dt;
        rk.y += rk.vy * dt;

        const rgb = palette[rk.paletteIndex % palette.length];
        for (let t = 1; t < rk.trail.length; t++) {
          const ratio = t / rk.trail.length;
          ctx!.strokeStyle = `rgba(${rgb}, ${(ratio * (isLight ? 0.52 : 0.7)).toFixed(3)})`;
          ctx!.lineWidth = 1.8 * ratio;
          ctx!.lineCap = "round";
          ctx!.beginPath();
          ctx!.moveTo(rk.trail[t - 1].x, rk.trail[t - 1].y);
          ctx!.lineTo(rk.trail[t].x, rk.trail[t].y);
          ctx!.stroke();
        }
        ctx!.fillStyle = `rgba(${rgb}, ${(isLight ? 0.9 : 0.98).toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(rk.x, rk.y, 2, 0, Math.PI * 2);
        ctx!.fill();

        if (rk.y <= rk.targetY || rk.vy >= -24) {
          detonate(rk.x, rk.y, rk.paletteIndex, rk.style, viewW < 640 ? 0.78 : 1.05);
          rockets.splice(i, 1);
        }
      }

      // 4. Soft radial burst flashes
      for (let i = flashes.length - 1; i >= 0; i--) {
        const fl = flashes[i];
        fl.age += dt;
        if (fl.age >= fl.life) {
          flashes.splice(i, 1);
          continue;
        }
        const t = fl.age / fl.life;
        const fade = Math.pow(1 - t, 1.8);
        const rgb = palette[fl.paletteIndex % palette.length];
        const rad = fl.r * (0.4 + 0.6 * t);
        const g = ctx!.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, rad);
        g.addColorStop(0, `rgba(${rgb}, ${(fade * (isLight ? 0.18 : 0.28)).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(${rgb}, ${(fade * (isLight ? 0.06 : 0.1)).toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(fl.x, fl.y, rad, 0, Math.PI * 2);
        ctx!.fill();
      }

      // 5. Firework sparks with silky multi-segment glowing trails
      const frameScale = dt * 60;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) {
          sparks.splice(i, 1);
          continue;
        }
        const damping = Math.pow(s.drag, frameScale);
        s.vx *= damping;
        s.vy = s.vy * damping + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 8) s.trail.shift();

        const t = s.age / s.life;
        const baseFade = t < 0.12 ? t / 0.12 : Math.pow(1 - (t - 0.12) / 0.88, 1.3);
        const flicker = s.twinkle && t > 0.45 ? 0.5 + 0.5 * Math.sin(now * 0.028 + s.phase) : 1;
        const alpha = baseFade * flicker * (isLight ? 0.72 : 0.82);
        if (alpha <= 0.01) continue;

        const rgb = palette[s.paletteIndex % palette.length];
        ctx!.lineCap = "round";
        for (let k = 1; k < s.trail.length; k++) {
          const segRatio = k / s.trail.length;
          ctx!.strokeStyle = `rgba(${rgb}, ${(alpha * segRatio * 0.78).toFixed(3)})`;
          ctx!.lineWidth = Math.max(0.65, s.r * segRatio * (0.55 + 0.45 * (1 - t)));
          ctx!.beginPath();
          ctx!.moveTo(s.trail[k - 1].x, s.trail[k - 1].y);
          ctx!.lineTo(s.trail[k].x, s.trail[k].y);
          ctx!.stroke();
        }

        // Luminous spark head
        ctx!.fillStyle = isLight
          ? `rgba(${rgb}, ${Math.min(1, alpha * 1.1).toFixed(3)})`
          : `rgba(255, 250, 236, ${Math.min(1, alpha * 1.05).toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(s.x, s.y, s.r * (0.5 + 0.5 * (1 - t)), 0, Math.PI * 2);
        ctx!.fill();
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
        renderStaticStarlight();
        return;
      }
      if (!motes.length) seedMotes();
      if (!raf) raf = requestAnimationFrame(draw);
    }

    const onResize = () => {
      resize();
      if (motion.matches) renderStaticStarlight();
      else seedMotes();
    };

    const onThemeChange = () => {
      if (motion.matches) renderStaticStarlight();
    };

    const resizeObserver = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          resize();
          if (motion.matches) renderStaticStarlight();
        })
      : null;
    resizeObserver?.observe(canvas);

    document.addEventListener("visibilitychange", syncCanvas);
    window.addEventListener("resize", onResize);
    window.addEventListener("themechange", onThemeChange);
    window.addEventListener("portfolio-ny-celebrate", triggerSalvo);
    motion.addEventListener("change", syncCanvas);

    syncCanvas();

    // Welcome 2027 opening salvo shortly after mount
    const welcomeTimer = window.setTimeout(() => {
      if (!motion.matches && !document.hidden) {
        const scale = viewW < 640 ? 0.78 : 1.05;
        detonate(viewW * 0.48, viewH * 0.2, 0, "willow", scale);
        launchRocket(viewW * 0.24, viewH * 0.22, "chrysanthemum");
        nextLaunch = performance.now() + 3400;
      }
    }, 500);

    return () => {
      window.clearTimeout(welcomeTimer);
      stopCanvas();
      resizeObserver?.disconnect();
      document.removeEventListener("visibilitychange", syncCanvas);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("themechange", onThemeChange);
      window.removeEventListener("portfolio-ny-celebrate", triggerSalvo);
      motion.removeEventListener("change", syncCanvas);
    };
  }, []);

  return <canvas ref={canvasRef} className="seasonal-canvas" aria-hidden="true" />;
}
