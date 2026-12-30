"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { DEFAULT_KOI_THEME, KoiThemeConfig, loadKoiTheme, resolveKoiColor } from "@/lib/koiTheme";

const ROUTES = [
  { name: "Goals", href: "/goals" },
  { name: "Study Hub", href: "/study" },
  { name: "Planner", href: "/planner" },
  { name: "Habits", href: "/habits" },
  { name: "Health", href: "/gym" },
  { name: "My Resources", href: "/resources" },
  { name: "Journal", href: "/journal" },
  { name: "Meetings", href: "/meetings" },
];

type Koi = {
  i: number;
  route: (typeof ROUTES)[number];
  phase: number;
  speed: number;
  scale: number;
  ampX: number;
  ampY: number;
  cx: number;
  cy: number;
  glow: number;
  hovered: boolean;
  x: number;
  y: number;
  heading: number;
};

type Ripple = { x: number; y: number; r: number; maxR: number; alpha: number; born: number; speed: number };

export default function KoiPondCanvas() {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const badgeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const themeRef = useRef<KoiThemeConfig>(DEFAULT_KOI_THEME);
  const hoveredRef = useRef<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const wakeTimerRef = useRef(0);
  const koiRef = useRef<Koi[]>([]);
  const ripplesRef = useRef<Ripple[]>([]);

  useEffect(() => {
    themeRef.current = loadKoiTheme();
    const onTheme = (e: Event) => {
      const custom = e as CustomEvent<KoiThemeConfig>;
      themeRef.current = custom.detail || loadKoiTheme();
    };
    window.addEventListener("koi:theme-updated", onTheme);
    return () => window.removeEventListener("koi:theme-updated", onTheme);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const container = containerRef.current!;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d")!;
    let dpr = window.devicePixelRatio || 1;
    let width = 0;
    let height = 0;
    let drawNow: ((now?: number) => void) | null = null;

    function resize() {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (Math.abs(rect.width - width) < 1 && Math.abs(rect.height - height) < 1) return;
      dpr = window.devicePixelRatio || 1;
      width = rect.width;
      height = rect.height;
      const viewW = Math.max(width, window.innerWidth);
      const viewH = Math.max(height, window.innerHeight);
      const targetW = Math.max(1, Math.floor(viewW * dpr));
      const targetH = Math.max(1, Math.floor(viewH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        canvas.style.width = `${viewW}px`;
        canvas.style.height = `${viewH}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    resize();
    window.addEventListener("resize", resize);

    const ro = new ResizeObserver(() => {
      const prevW = width;
      resize();
      if (prevW > 0 && Math.abs(width - prevW) > 10) {
        koiRef.current.forEach((k) => {
          k.cx = Math.min(width - 90, Math.max(90, k.cx * (width / prevW)));
          k.x = Math.min(width - 70, Math.max(70, k.x * (width / prevW)));
        });
      }
    });
    ro.observe(container);

    const cx = width * 0.5;
    const cy = height * 0.48;
    const maxHoriz = Math.max(55, width * 0.5 - 76);
    const maxVert = Math.max(85, height * 0.5 - 125);
    koiRef.current = ROUTES.map((route, i) => {
      const phase = (i / ROUTES.length) * Math.PI * 2;
      const ampX = Math.min(110 + (i % 3) * 55, maxHoriz * 0.58);
      const ampY = Math.min(60 + (i % 3) * 35, maxVert * 0.58);
      const orbitX = Math.min(130, maxHoriz * 0.42);
      const orbitY = Math.min(90, maxVert * 0.42);
      const baseX = cx + Math.cos(phase) * orbitX;
      const baseY = cy + Math.sin(phase) * orbitY;
      return {
        i, route, phase,
        speed: 0.22 + (i % 3) * 0.05,
        scale: 0.82 + (i % 4) * 0.1,
        ampX, ampY, cx: baseX, cy: baseY, glow: 0, hovered: false,
        x: baseX + Math.cos(phase) * ampX,
        y: baseY + Math.sin(phase) * ampY,
        heading: phase + Math.PI * 0.5,
      };
    });

    function spawnRipple(x: number, y: number, mult: number) {
      ripplesRef.current.push({ x, y, r: 2, maxR: 80 + 50 * mult + Math.random() * 50, alpha: 0.4 * mult, born: performance.now(), speed: 0.8 + Math.random() * 0.7 });
    }

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
      if (Math.hypot(pointerRef.current.x - lastPointerRef.current.x, pointerRef.current.y - lastPointerRef.current.y) > 24) {
        spawnRipple(pointerRef.current.x, pointerRef.current.y, 1);
        lastPointerRef.current = { x: pointerRef.current.x, y: pointerRef.current.y };
      }
    };
    const onClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
      spawnRipple(pointerRef.current.x, pointerRef.current.y, 1.7);
    };
    container.addEventListener("mousemove", onMove);
    container.addEventListener("mousedown", onClick);

    const lerpAngle = (a: number, b: number, t: number) => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * t;
    function drawGlowAura(k: Koi, t: number) {
      if (k.glow <= 0.02) return;
      const radius = 64 * k.scale * (1 + Math.sin(t * 4.5) * 0.08);
      ctx.save();
      const aura = ctx.createRadialGradient(k.x, k.y, 4, k.x, k.y, radius);
      aura.addColorStop(0, `rgba(255, 224, 150, ${0.55 * k.glow})`);
      aura.addColorStop(0.45, `rgba(34, 211, 238, ${0.32 * k.glow})`);
      aura.addColorStop(1, "rgba(34, 211, 238, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(k.x, k.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawKoi(k: Koi, t: number, dt: number) {
      const fishColor = resolveKoiColor(themeRef.current, k.i, t);
      const dotEl = dotRefs.current[k.i];
      if (dotEl) {
        dotEl.style.backgroundColor = fishColor;
        dotEl.style.boxShadow = `0 0 8px ${fishColor}`;
      }

      const isAttracted = k.hovered && pointerRef.current.active;
      k.glow += ((k.hovered ? 1 : 0) - k.glow) * Math.min(1, dt * 7);

      if (isAttracted) {
        const dx = pointerRef.current.x - k.x;
        const dy = pointerRef.current.y - k.y;
        const dist = Math.hypot(dx, dy);
        k.heading = lerpAngle(k.heading, Math.atan2(dy, dx), Math.min(1, dt * 4.5));
        if (dist > 48) {
          const swimSpeed = Math.min(165, dist * 1.6);
          k.x += Math.cos(k.heading) * swimSpeed * dt;
          k.y += Math.sin(k.heading) * swimSpeed * dt;
        }
        k.cx = k.x - (Math.cos(k.phase) * k.ampX + Math.cos(k.phase * 2.1 + k.i) * 28);
        k.cy = k.y - (Math.sin(k.phase) * k.ampY + Math.sin(k.phase * 1.7 + k.i * 1.3) * 18);
      } else {
        k.phase += dt * k.speed;
        const targetX = k.cx + Math.cos(k.phase) * k.ampX + Math.cos(k.phase * 2.1 + k.i) * 28;
        const targetY = k.cy + Math.sin(k.phase) * k.ampY + Math.sin(k.phase * 1.7 + k.i * 1.3) * 18;
        const moveX = targetX - k.x;
        const moveY = targetY - k.y;
        if (Math.hypot(moveX, moveY) > 0.05) {
          k.heading = lerpAngle(k.heading, Math.atan2(moveY, moveX), Math.min(1, dt * 5));
        }
        k.x += moveX * Math.min(1, dt * 4.5);
        k.y += moveY * Math.min(1, dt * 4.5);
      }
      if (width > 0 && height > 0) {
        const padX = Math.min(72, width * 0.2);
        k.x = Math.min(width - padX, Math.max(padX, k.x));
        k.y = Math.min(height - 135, Math.max(92, k.y));
      }

      const sway = Math.sin(t * 2.5 + k.i) * 4.5;
      const tailWag = Math.sin(t * (isAttracted ? 12 : 9) + k.i * 2.2) * 0.26;
      drawGlowAura(k, t);

      const sh = ctx.createRadialGradient(k.x + 3, k.y + 8, 2, k.x + 3, k.y + 8, 44 * k.scale);
      sh.addColorStop(0, "rgba(0,0,0,0.3)");
      sh.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(k.x + 3, k.y + 8, 44 * k.scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.heading);
      if (k.glow > 0.02) {
        ctx.shadowColor = `rgba(255, 224, 150, ${0.9 * k.glow})`;
        ctx.shadowBlur = 22 * k.glow;
      }

      const s = Math.sin(t * 2 + k.i * 1.4) * 4;
      const bodyGrad = ctx.createLinearGradient(-20 * k.scale, 0, 20 * k.scale, 0);
      bodyGrad.addColorStop(0, "rgba(255,255,255,0.94)");
      bodyGrad.addColorStop(0.35, fishColor);
      bodyGrad.addColorStop(1, fishColor);

      ctx.beginPath();
      ctx.moveTo(-17 * k.scale + s, 0);
      ctx.bezierCurveTo(-11 * k.scale + s, -13 * k.scale, -5 * k.scale + s, -17 * k.scale + sway, 3 * k.scale + s, -9 * k.scale);
      ctx.bezierCurveTo(9 * k.scale + s, -1 * k.scale, 17 * k.scale + s, 3 * k.scale, 21 * k.scale + s, 0);
      ctx.bezierCurveTo(17 * k.scale - s, -1 * k.scale, 9 * k.scale - s, -7 * k.scale - sway, 3 * k.scale - s, -9 * k.scale - sway);
      ctx.bezierCurveTo(-5 * k.scale - s, -13 * k.scale - sway, -11 * k.scale - s, -9 * k.scale, -17 * k.scale - s, 0);
      ctx.closePath();
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(-3 * k.scale + s, -1 * k.scale + sway, 7 * k.scale, 5.5 * k.scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(15 * k.scale + s, -1 * k.scale, 1.4 * k.scale, 0, Math.PI * 2);
      ctx.fillStyle = "#121212";
      ctx.fill();

      ctx.save();
      ctx.translate(-17 * k.scale + s, 0);
      ctx.rotate(tailWag);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-9 * k.scale, -7 * k.scale, -13 * k.scale, 0, -9 * k.scale, 7 * k.scale);
      ctx.bezierCurveTo(-7 * k.scale, 5 * k.scale, -4 * k.scale, 0, 0, 0);
      ctx.fillStyle = fishColor;
      ctx.fill();
      ctx.restore();
      ctx.restore();
    }

    drawNow = function draw(now = 0) {
      if (!lastFrameRef.current) lastFrameRef.current = now;
      const dt = Math.min(0.05, (now - lastFrameRef.current) * 0.001);
      lastFrameRef.current = now;
      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      wakeTimerRef.current += dt * 1000;
      if (wakeTimerRef.current > 700) {
        wakeTimerRef.current = 0;
        koiRef.current.forEach((k) => spawnRipple(k.x, k.y, k.hovered ? 1.15 : 0.75));
      }

      koiRef.current.forEach((k) => {
        k.hovered = hoveredRef.current === k.i || selectedRef.current === k.i;
        drawKoi(k, t, dt);
      });

      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rp = ripplesRef.current[i];
        const progress = Math.min(1, (now - rp.born) / 900);
        rp.r += rp.speed;
        rp.alpha = (1 - progress) * rp.alpha;
        if (rp.r >= rp.maxR || rp.alpha <= 0.02) { ripplesRef.current.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = rp.alpha;
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      koiRef.current.forEach((k, i) => {
        const el = badgeRefs.current[i];
        if (!el) return;
        const rawLeft = k.x + Math.cos(k.heading) * 12;
        const clampedLeft = Math.min(width - 66, Math.max(66, rawLeft));
        el.style.left = `${clampedLeft}px`;
        el.style.top = `${Math.max(76, k.y - 34)}px`;
        el.style.transform = "translate(-50%, -100%)";
        el.style.opacity = k.hovered ? "1" : "0.88";
        el.style.display = "block";
      });

    };

    function loop(now = 0) {
      drawNow?.(now);
      rafRef.current = requestAnimationFrame(loop);
    }

    drawNow?.(performance.now());
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("resize", resize);
      ro.disconnect();
      container.removeEventListener("mousemove", onMove);
      container.removeEventListener("mousedown", onClick);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleBadgeClick = (i: number, href: string) => () => {
    selectedRef.current = i;
    setTimeout(() => router.push(href), 320);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-10 pointer-events-none" />
      <div className="absolute inset-0 w-full h-full pointer-events-auto">
        {ROUTES.map((route, i) => {
          const active = pathname === route.href;
          return (
            <div
              key={route.href}
              ref={(el) => { badgeRefs.current[i] = el ?? null; }}
              onMouseEnter={() => { hoveredRef.current = i; }}
              onMouseLeave={() => { if (hoveredRef.current === i) hoveredRef.current = null; }}
              onClick={handleBadgeClick(i, route.href)}
              onKeyDown={(e) => { if (e.key === "Enter") handleBadgeClick(i, route.href)(); }}
              className={`absolute z-20 inline-flex items-center gap-1.5 rounded-full border border-cyan-100/40 bg-gradient-to-r from-sky-100/[0.24] to-cyan-100/[0.14] backdrop-blur-xl px-3.5 py-1.5 text-xs font-medium text-white shadow-[0_6px_20px_rgba(4,24,32,0.28),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-300 cursor-pointer select-none hover:border-white/70 hover:from-sky-100/[0.35] hover:to-cyan-100/[0.22] hover:shadow-[0_0_20px_rgba(224,242,254,0.45)] ${active ? "ring-1 ring-white/80 from-sky-100/[0.38] to-cyan-100/[0.24]" : ""}`}
              role="button"
              tabIndex={0}
              style={{ display: "none" }}
            >
              <span
                ref={(el) => { dotRefs.current[i] = el ?? null; }}
                className="w-2 h-2 rounded-full bg-[#E85D2A] shadow-[0_0_8px_rgba(232,93,42,0.9)]"
              />
              {route.name}
            </div>
          );
        })}
      </div>
    </div>
  );
}
