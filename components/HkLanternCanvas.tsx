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
];

const DEFAULT_LANTERN_COLORS = [
  "#EF4444",
  "#F97316",
  "#DC2626",
  "#F59E0B",
  "#E11D48",
  "#EA580C",
  "#B91C1C",
];

// Strung across two sagging overhead street cables
const LANTERN_SPOTS = [
  { rx: 0.14, ry: 0.25 },
  { rx: 0.32, ry: 0.30 },
  { rx: 0.50, ry: 0.32 },
  { rx: 0.68, ry: 0.30 },
  { rx: 0.86, ry: 0.25 },
  { rx: 0.26, ry: 0.54 },
  { rx: 0.74, ry: 0.54 },
];

type LanternNode = {
  i: number;
  route: (typeof ROUTES)[number];
  rx: number;
  ry: number;
  phase: number;
  glow: number;
  hovered: boolean;
};

// Returns 0.0 (bright daytime) -> 0.55 (dusk) -> 1.0 (full night, bright glowing lanterns)
function getNightFactor(): number {
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  if (h >= 19.5 || h < 5.5) return 1.0;
  if (h >= 17.0 && h < 19.5) return (h - 17.0) / 2.5;
  if (h >= 5.5 && h < 7.5) return 1.0 - (h - 5.5) / 2.0;
  return 0.08;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mixRgb(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const r = Math.round(lerpNum(c1[0], c2[0], t));
  const g = Math.round(lerpNum(c1[1], c2[1], t));
  const b = Math.round(lerpNum(c1[2], c2[2], t));
  return `rgb(${r},${g},${b})`;
}

export default function HkLanternCanvas({ backgroundOnly = false }: { backgroundOnly?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const badgeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const themeRef = useRef<KoiThemeConfig>(DEFAULT_KOI_THEME);
  const hoveredRef = useRef<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  const moveModeRef = useRef<boolean>(false);
  const draggingIdxRef = useRef<number | null>(null);
  const draggedMovedRef = useRef<boolean>(false);
  const moveHoverIdxRef = useRef<number | null>(null);
  const lotusesRef = useRef<LanternNode[]>([]);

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
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const main = canvas.getContext("2d")!;

    const px = document.createElement("canvas");
    const ctx = px.getContext("2d")!;
    const PX_H = 290;
    let PX_W = 480;
    let width = 0;
    let height = 0;
    let sceneW = 0;

    function resize() {
      const rect = container!.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      sceneW = Math.max(width, window.innerWidth);
      PX_W = Math.max(220, Math.round((PX_H * sceneW) / height));
      px.width = PX_W;
      px.height = PX_H;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas!.width = Math.floor(sceneW * dpr);
      canvas!.height = Math.floor(height * dpr);
      canvas!.style.width = `${sceneW}px`;
      canvas!.style.height = `${height}px`;
      main.setTransform(dpr, 0, 0, dpr, 0, 0);
      main.imageSmoothingEnabled = false;
    }
    resize();
    window.addEventListener("resize", resize);

    let savedSpots = LANTERN_SPOTS;
    try {
      const raw = window.localStorage.getItem("planner2027_hk_lantern_spots");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === ROUTES.length) savedSpots = parsed;
      }
    } catch {}

    lotusesRef.current = ROUTES.map((route, i) => ({
      i,
      route,
      rx: savedSpots[i]?.rx ?? LANTERN_SPOTS[i].rx,
      ry: savedSpots[i]?.ry ?? LANTERN_SPOTS[i].ry,
      phase: i * 1.15,
      glow: 0,
      hovered: false,
    }));

    const onMoveToggle = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      moveModeRef.current = Boolean(custom.detail);
    };
    const onContainerPointerDown = (e: PointerEvent) => {
      if (!moveModeRef.current) return;
      const rect = container.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const padX = Math.min(68, rect.width * 0.14);
      let closestIdx: number | null = null;
      let closestDist = 52;
      lotusesRef.current.forEach((l, idx) => {
        const lx = Math.min(rect.width - padX, Math.max(padX, rect.width * l.rx));
        const ly = Math.min(rect.height - 115, Math.max(85, rect.height * l.ry));
        const d = Math.hypot(mx - lx, my - ly);
        if (d < closestDist) {
          closestDist = d;
          closestIdx = idx;
        }
      });
      if (closestIdx !== null) {
        draggingIdxRef.current = closestIdx;
        draggedMovedRef.current = false;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (moveModeRef.current && draggingIdxRef.current === null) {
        const rect = container.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const padX = Math.min(68, rect.width * 0.14);
        let found: number | null = null;
        let bestDist = 52;
        lotusesRef.current.forEach((l, idx) => {
          const lx = Math.min(rect.width - padX, Math.max(padX, rect.width * l.rx));
          const ly = Math.min(rect.height - 115, Math.max(85, rect.height * l.ry));
          const d = Math.hypot(mx - lx, my - ly);
          if (d < bestDist) {
            bestDist = d;
            found = idx;
          }
        });
        moveHoverIdxRef.current = found;
        container.style.cursor = found !== null ? "grab" : "";
      } else if (draggingIdxRef.current !== null) {
        container.style.cursor = "grabbing";
      } else {
        container.style.cursor = "";
      }
      if (draggingIdxRef.current === null) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      draggedMovedRef.current = true;
      const l = lotusesRef.current[draggingIdxRef.current];
      if (!l) return;
      l.rx = Math.min(0.90, Math.max(0.10, (e.clientX - rect.left) / rect.width));
      l.ry = Math.min(0.82, Math.max(0.16, (e.clientY - rect.top) / rect.height));
    };
    const onPointerUp = () => {
      if (draggingIdxRef.current !== null) {
        draggingIdxRef.current = null;
        const spots = lotusesRef.current.map((l) => ({ rx: l.rx, ry: l.ry }));
        window.localStorage.setItem("planner2027_hk_lantern_spots", JSON.stringify(spots));
      }
    };

    window.addEventListener("garden:move-mode", onMoveToggle);
    container.addEventListener("pointerdown", onContainerPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const stars = Array.from({ length: 75 }, (_, i) => ({
      rx: ((i * 79) % 100) / 100,
      ry: ((i * 37) % 45) / 100,
      phase: i * 0.9,
      big: i % 6 === 0,
    }));

    function drawSkylineAndStreet(t: number, night: number) {
      const waterY = Math.round(PX_H * 0.72);
      const paneW = Math.round(PX_W * Math.min(1, width / Math.max(1, sceneW)));

      const sky = ctx.createLinearGradient(0, 0, 0, waterY);
      sky.addColorStop(0, mixRgb([72, 138, 208], [8, 10, 32], night));
      sky.addColorStop(0.55, mixRgb([138, 186, 226], [24, 18, 56], night));
      sky.addColorStop(1, mixRgb([238, 198, 168], [62, 24, 58], night));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, PX_W, waterY);

      if (night > 0.25) {
        stars.forEach((st) => {
          const a = (night - 0.25) * 1.2 * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + st.phase)));
          ctx.fillStyle = `rgba(255, 250, 235, ${Math.min(0.95, a)})`;
          ctx.fillRect(Math.round(PX_W * st.rx), Math.round(PX_H * st.ry), st.big ? 2 : 1, st.big ? 2 : 1);
        });
      }

      ctx.fillStyle = mixRgb([96, 128, 166], [16, 18, 44], night);
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.lineTo(0, Math.round(PX_H * 0.48));
      ctx.quadraticCurveTo(PX_W * 0.28, Math.round(PX_H * 0.34), PX_W * 0.56, Math.round(PX_H * 0.47));
      ctx.quadraticCurveTo(PX_W * 0.82, Math.round(PX_H * 0.36), PX_W, Math.round(PX_H * 0.46));
      ctx.lineTo(PX_W, waterY);
      ctx.closePath();
      ctx.fill();

      const towers = [
        { rx: 0.20, w: 18, h: 72, spire: true },
        { rx: 0.30, w: 22, h: 86, spire: false },
        { rx: 0.42, w: 16, h: 64, spire: false },
        { rx: 0.56, w: 24, h: 92, spire: false },
        { rx: 0.68, w: 18, h: 74, spire: true },
        { rx: 0.79, w: 20, h: 68, spire: false },
      ];
      towers.forEach((tw, idx) => {
        const tx = Math.round(paneW * tw.rx);
        const ty = waterY - tw.h;
        ctx.fillStyle = mixRgb([76, 102, 138], [14, 18, 42], night);
        ctx.fillRect(tx - Math.floor(tw.w / 2), ty, tw.w, tw.h);
        if (tw.spire) ctx.fillRect(tx - 1, ty - 14, 2, 14);
        const winAlpha = 0.12 + night * 0.75;
        ctx.fillStyle = idx % 2 === 0 ? `rgba(254, 240, 138, ${winAlpha})` : `rgba(186, 230, 253, ${winAlpha})`;
        for (let wy = ty + 6; wy < waterY - 8; wy += 6) {
          for (let wx = tx - Math.floor(tw.w / 2) + 3; wx < tx + Math.floor(tw.w / 2) - 3; wx += 5) {
            if ((wx + wy + idx) % 3 !== 0) ctx.fillRect(wx, wy, 2, 3);
          }
        }
      });

      const drawTongLau = (bx: number, bw: number, bh: number, flip: boolean) => {
        const by = waterY - bh;
        ctx.fillStyle = mixRgb([124, 96, 94], [26, 16, 36], night);
        ctx.fillRect(bx, by, bw, bh);
        for (let floor = 0; floor < 4; floor++) {
          const fy = by + 12 + floor * 26;
          ctx.fillStyle = mixRgb([88, 66, 68], [16, 10, 26], night);
          ctx.fillRect(bx - 2, fy + 16, bw + 4, 3);
          ctx.fillStyle = `rgba(253, 224, 71, ${0.15 + night * 0.72})`;
          ctx.fillRect(bx + 6, fy + 3, 8, 11);
          ctx.fillRect(bx + bw - 14, fy + 3, 8, 11);
        }
        const signX = flip ? bx - 12 : bx + bw + 2;
        const neonGlow = 0.35 + night * 0.65;
        ctx.fillStyle = `rgba(244, 63, 94, ${neonGlow})`;
        ctx.fillRect(signX, by + 22, 10, 34);
        ctx.strokeStyle = `rgba(254, 205, 211, ${neonGlow})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(signX, by + 22, 10, 34);
        ctx.fillStyle = `rgba(56, 189, 248, ${neonGlow})`;
        ctx.fillRect(signX + (flip ? -4 : 4), by + 64, 9, 28);
      };

      drawTongLau(0, 42, 128, false);
      drawTongLau(Math.max(paneW - 42, 140), 42, 134, true);

      const water = ctx.createLinearGradient(0, waterY, 0, PX_H);
      water.addColorStop(0, mixRgb([38, 86, 136], [10, 14, 36], night));
      water.addColorStop(1, mixRgb([22, 54, 94], [6, 8, 22], night));
      ctx.fillStyle = water;
      ctx.fillRect(0, waterY, PX_W, PX_H - waterY);

      for (let r = 0; r < 18; r++) {
        const ry = waterY + 4 + r * 4;
        const wave = Math.round(Math.sin(t * 2.2 + r * 0.7) * 3);
        const alpha = (0.14 + night * 0.36) * (1 - r / 20);
        ctx.fillStyle = r % 2 === 0 ? `rgba(251, 191, 36, ${alpha})` : `rgba(244, 63, 94, ${alpha})`;
        ctx.fillRect(Math.round(paneW * 0.25) + wave, ry, 28, 1);
        ctx.fillRect(Math.round(paneW * 0.65) - wave, ry, 32, 1);
      }
    }

    function drawOverheadCables(night: number) {
      const scaleX = PX_W / Math.max(1, sceneW);
      const scaleY = PX_H / Math.max(1, height);
      ctx.strokeStyle = night > 0.5 ? "rgba(15, 12, 28, 0.85)" : "rgba(45, 35, 55, 0.75)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, Math.round(height * 0.16 * scaleY));
      for (let i = 0; i < 5; i++) {
        const l = lotusesRef.current[i];
        if (!l) continue;
        ctx.lineTo(Math.round(width * l.rx * scaleX), Math.round(height * l.ry * scaleY) - 14);
      }
      ctx.lineTo(Math.round(width * scaleX), Math.round(height * 0.16 * scaleY));
      ctx.stroke();
    }

    function drawHangingLantern(l: LanternNode, t: number, dt: number, night: number) {
      if (backgroundOnly) return;
      const cfg = themeRef.current;
      const baseCol = cfg.mode === "default" ? DEFAULT_LANTERN_COLORS[l.i % DEFAULT_LANTERN_COLORS.length] : resolveKoiColor(cfg, l.i, t);
      const dotEl = dotRefs.current[l.i];
      if (dotEl) { dotEl.style.backgroundColor = baseCol; dotEl.style.boxShadow = `0 0 8px ${baseCol}`; }
      l.hovered = hoveredRef.current === l.i || selectedRef.current === l.i || (moveModeRef.current && (moveHoverIdxRef.current === l.i || draggingIdxRef.current === l.i));
      l.glow += ((l.hovered ? 1 : 0) - l.glow) * Math.min(1, dt * 7);
      const scaleX = PX_W / Math.max(1, sceneW);
      const scaleY = PX_H / Math.max(1, height);
      const padX = Math.min(68, width * 0.14);
      const swing = Math.sin(t * 1.8 + l.phase) * (2.5 + l.glow * 2.5);
      const screenLx = Math.min(width - padX, Math.max(padX, width * l.rx)) + swing;
      const screenLy = Math.min(height - 115, Math.max(85, height * l.ry));
      const lx = Math.round(screenLx * scaleX);
      const ly = Math.round(screenLy * scaleY);
      const brightness = Math.min(1, night * 0.85 + l.glow * 0.45);
      if (brightness > 0.08) {
        const rad = Math.round(18 + brightness * 16);
        const aura = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
        aura.addColorStop(0, `rgba(254, 240, 138, ${0.42 * brightness})`);
        aura.addColorStop(0.55, `rgba(249, 115, 22, ${0.22 * brightness})`);
        aura.addColorStop(1, "rgba(249, 115, 22, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(lx, ly, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#18181B";
      ctx.fillRect(lx, ly - 14, 1, 5);
      ctx.fillStyle = "#FBBF24";
      ctx.fillRect(lx - 4, ly - 9, 9, 2);
      ctx.fillRect(lx - 4, ly + 7, 9, 2);
      ctx.fillStyle = baseCol;
      ctx.fillRect(lx - 6, ly - 7, 13, 14);
      ctx.fillRect(lx - 8, ly - 5, 17, 10);
      ctx.fillStyle = `rgba(254, 249, 195, ${0.35 + brightness * 0.6})`;
      ctx.fillRect(lx - 4, ly - 4, 9, 8);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + brightness * 0.7})`;
      ctx.fillRect(lx - 2, ly - 2, 5, 4);
      ctx.fillStyle = "rgba(69, 10, 10, 0.35)";
      ctx.fillRect(lx - 4, ly - 7, 1, 14);
      ctx.fillRect(lx + 4, ly - 7, 1, 14);
      const tasselShift = Math.round(Math.sin(t * 2.4 + l.phase) * 1.4);
      ctx.fillStyle = "#F59E0B";
      ctx.fillRect(lx, ly + 9, 1, 3);
      ctx.fillStyle = baseCol;
      ctx.fillRect(lx - 1 + tasselShift, ly + 12, 3, 5);
      const el = badgeRefs.current[l.i];
      if (el) {
        el.style.left = `${Math.min(width - 66, Math.max(66, screenLx))}px`;
        el.style.top = `${Math.min(height - 74, screenLy + 34)}px`;
        el.style.transform = "translate(-50%, 0)";
        el.style.opacity = l.hovered ? "1" : "0.95";
        el.style.display = "block";
      }
    }

    let raf = 0;
    let last = 0;
    const loop = (now = 0) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const t = now / 1000;
      const night = getNightFactor();
      ctx.clearRect(0, 0, PX_W, PX_H);
      drawSkylineAndStreet(t, night);
      drawOverheadCables(night);
      lotusesRef.current.forEach((l) => drawHangingLantern(l, t, dt, night));
      main.clearRect(0, 0, sceneW, height);
      main.imageSmoothingEnabled = false;
      main.drawImage(px, 0, 0, sceneW, height);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("garden:move-mode", onMoveToggle);
      container.removeEventListener("pointerdown", onContainerPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      cancelAnimationFrame(raf);
    };
  }, [backgroundOnly]);

  const handleBadgeClick = (i: number, href: string) => () => {
    if (moveModeRef.current || draggedMovedRef.current) { draggedMovedRef.current = false; return; }
    selectedRef.current = i;
    setTimeout(() => router.push(href), 240);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <canvas ref={canvasRef} style={{ imageRendering: "pixelated" }} className="fixed inset-0 block z-0 pointer-events-none" />
      {!backgroundOnly && (
        <div className="absolute inset-0 w-full h-full pointer-events-auto">
          {ROUTES.map((route, i) => {
            const active = pathname === route.href;
            return (
              <div key={route.href} ref={(el) => { badgeRefs.current[i] = el ?? null; }} onMouseEnter={() => { hoveredRef.current = i; }} onMouseLeave={() => { if (hoveredRef.current === i) hoveredRef.current = null; }} onPointerDown={() => { if (moveModeRef.current) { draggingIdxRef.current = i; draggedMovedRef.current = false; } }} onClick={handleBadgeClick(i, route.href)} onKeyDown={(e) => { if (e.key === "Enter") handleBadgeClick(i, route.href)(); }} className={`absolute z-20 inline-flex items-center gap-1.5 rounded-full border border-amber-200/50 bg-[#261024]/85 backdrop-blur-xl px-3 py-1 text-xs font-medium text-amber-50 shadow-[0_6px_20px_rgba(12,6,24,0.5)] transition-colors duration-300 cursor-pointer select-none hover:border-amber-200 hover:bg-[#3B1636]/95 ${active ? "ring-1 ring-amber-200" : ""}`} role="button" tabIndex={0} style={{ display: "none" }}>
                <span ref={(el) => { dotRefs.current[i] = el ?? null; }} className="w-2 h-2 rounded-full bg-[#EF4444]" />
                {route.name}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
