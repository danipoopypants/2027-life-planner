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

const GARDEN_PALETTE = [
  "#F4A261", // Marigold
  "#F7A8B8", // Peony Pink
  "#E9C46A", // Buttercup Gold
  "#98D8C8", // Mint Blossom
  "#F28482", // Wild Rose
  "#CDB4DB", // Lavender Crocus
  "#FFF3B0", // Daisy Cream
];

type Blossom = {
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
  spin: number;
  petals: number;
};

type Pollen = { x: number; y: number; vy: number; vx: number; r: number; alpha: number };

export default function GardenMeadowCanvas() {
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
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const blossomsRef = useRef<Blossom[]>([]);
  const pollenRef = useRef<Pollen[]>([]);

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

    function resize() {
      const rect = container.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const cx = width * 0.5;
    const cy = height * 0.48;
    const maxHoriz = Math.max(55, width * 0.5 - 76);
    const maxVert = Math.max(85, height * 0.5 - 125);

    blossomsRef.current = ROUTES.map((route, i) => {
      const phase = (i / ROUTES.length) * Math.PI * 2;
      const ampX = Math.min(95 + (i % 3) * 45, maxHoriz * 0.58);
      const ampY = Math.min(55 + (i % 3) * 30, maxVert * 0.58);
      const orbitX = Math.min(125, maxHoriz * 0.42);
      const orbitY = Math.min(85, maxVert * 0.42);
      const baseX = cx + Math.cos(phase) * orbitX;
      const baseY = cy + Math.sin(phase) * orbitY;
      return {
        i,
        route,
        phase,
        speed: 0.18 + (i % 3) * 0.04,
        scale: 0.9 + (i % 3) * 0.12,
        ampX,
        ampY,
        cx: baseX,
        cy: baseY,
        glow: 0,
        hovered: false,
        x: baseX + Math.cos(phase) * ampX,
        y: baseY + Math.sin(phase) * ampY,
        spin: i * 0.8,
        petals: 5 + (i % 4),
      };
    });

    pollenRef.current = Array.from({ length: 28 }, () => ({
      x: Math.random() * Math.max(400, width),
      y: Math.random() * Math.max(600, height),
      vy: -8 - Math.random() * 12,
      vx: (Math.random() - 0.5) * 10,
      r: 1.5 + Math.random() * 2.2,
      alpha: 0.25 + Math.random() * 0.45,
    }));

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
    };
    container.addEventListener("mousemove", onMove);

    function drawFolkTree(tx: number, ty: number, r: number, color: string, style: "vein" | "dots" | "trunk") {
      ctx.save();
      ctx.fillStyle = "#3E2C23";
      ctx.fillRect(tx - r * 0.08, ty, r * 0.16, r * 0.85);
      ctx.beginPath();
      ctx.arc(tx, ty - r * 0.15, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      if (style === "vein") {
        ctx.strokeStyle = "rgba(255, 250, 235, 0.45)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tx, ty - r * 0.95);
        ctx.lineTo(tx, ty + r * 0.55);
        for (let k = -2; k <= 2; k++) {
          const yy = ty - r * 0.15 + k * r * 0.24;
          ctx.moveTo(tx, yy);
          ctx.lineTo(tx - r * 0.55, yy - r * 0.22);
          ctx.moveTo(tx, yy);
          ctx.lineTo(tx + r * 0.55, yy - r * 0.22);
        }
        ctx.stroke();
      } else if (style === "dots") {
        ctx.fillStyle = "rgba(255, 248, 220, 0.72)";
        const offsets = [[-0.4, -0.45], [0.35, -0.5], [-0.5, 0.05], [0.05, -0.15], [0.48, 0.08], [-0.22, 0.35], [0.28, 0.36]];
        offsets.forEach(([ox, oy]) => {
          ctx.beginPath();
          ctx.arc(tx + ox * r, ty - r * 0.15 + oy * r, r * 0.08, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        ctx.strokeStyle = "#3B281E";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx, ty + r * 0.5);
        ctx.lineTo(tx, ty - r * 0.45);
        ctx.moveTo(tx, ty - r * 0.1);
        ctx.lineTo(tx - r * 0.45, ty - r * 0.48);
        ctx.moveTo(tx, ty - r * 0.2);
        ctx.lineTo(tx + r * 0.45, ty - r * 0.52);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawCottage(cxPos: number, cyPos: number, s: number) {
      ctx.save();
      ctx.translate(cxPos, cyPos);
      ctx.scale(s, s);
      // White cottage wall
      ctx.fillStyle = "#FAF6EC";
      ctx.fillRect(-52, -32, 74, 46);
      ctx.fillRect(22, -20, 42, 34);
      // Warm brown roofs
      ctx.fillStyle = "#5C4033";
      ctx.beginPath();
      ctx.moveTo(-58, -32);
      ctx.lineTo(-15, -58);
      ctx.lineTo(28, -32);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(20, -20);
      ctx.lineTo(43, -38);
      ctx.lineTo(68, -20);
      ctx.closePath();
      ctx.fill();
      // Cottage windows & door
      ctx.fillStyle = "#2E3B32";
      ctx.fillRect(-38, -20, 14, 14);
      ctx.fillRect(-4, -20, 14, 14);
      ctx.fillRect(34, -10, 12, 12);
      ctx.fillStyle = "#E9C46A";
      ctx.fillRect(-20, -6, 11, 20);
      ctx.restore();
    }

    function drawMeadowBackdrop() {
      // Sky gradient with soft painterly streaks
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.35);
      sky.addColorStop(0, "#B8DCE5");
      sky.addColorStop(1, "#DCEEF2");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 6;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(width * (0.08 + i * 0.14), 18 + (i % 3) * 14);
        ctx.lineTo(width * (0.24 + i * 0.14), 6 + (i % 2) * 12);
        ctx.stroke();
      }

      // Rolling folk-art hills (sage, golden ochre, deep meadow green)
      ctx.fillStyle = "#A3B86C";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.22);
      ctx.quadraticCurveTo(width * 0.3, height * 0.12, width * 0.65, height * 0.24);
      ctx.quadraticCurveTo(width * 0.85, height * 0.29, width, height * 0.2);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#E4BE58";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.34);
      ctx.quadraticCurveTo(width * 0.45, height * 0.23, width, height * 0.36);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#6F9762";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.44);
      ctx.quadraticCurveTo(width * 0.28, height * 0.52, width * 0.62, height * 0.42);
      ctx.quadraticCurveTo(width * 0.85, height * 0.36, width, height * 0.46);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#487352";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.68);
      ctx.quadraticCurveTo(width * 0.5, height * 0.58, width, height * 0.7);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Storybook cottages & stylized trees
      drawCottage(width * 0.28, height * 0.23, 0.55);
      drawCottage(width * 0.52, height * 0.46, 0.95);
      drawFolkTree(width * 0.14, height * 0.54, 34, "#5E8B63", "vein");
      drawFolkTree(width * 0.25, height * 0.52, 28, "#2A6F68", "dots");
      drawFolkTree(width * 0.78, height * 0.58, 36, "#7BA05B", "trunk");
      drawFolkTree(width * 0.88, height * 0.78, 38, "#2A6F68", "dots");
      drawFolkTree(width * 0.18, height * 0.84, 36, "#8EB15C", "vein");
    }
    function resolveFlowerColor(idx: number, t: number): string {
      const cfg = themeRef.current;
      if (cfg.mode === "default") return GARDEN_PALETTE[idx % GARDEN_PALETTE.length];
      return resolveKoiColor(cfg, idx, t);
    }

    function drawBlossom(b: Blossom, t: number, dt: number) {
      const petalColor = resolveFlowerColor(b.i, t);
      const dotEl = dotRefs.current[b.i];
      if (dotEl) {
        dotEl.style.backgroundColor = petalColor;
        dotEl.style.boxShadow = `0 0 8px ${petalColor}`;
      }

      const isAttracted = b.hovered && pointerRef.current.active;
      b.glow += ((b.hovered ? 1 : 0) - b.glow) * Math.min(1, dt * 7);
      b.spin += dt * (b.hovered ? 1.1 : 0.35);

      if (isAttracted) {
        const dx = pointerRef.current.x - b.x;
        const dy = pointerRef.current.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 44) {
          const speed = Math.min(130, dist * 1.4);
          const ang = Math.atan2(dy, dx);
          b.x += Math.cos(ang) * speed * dt;
          b.y += Math.sin(ang) * speed * dt;
        }
        b.cx = b.x - Math.cos(b.phase) * b.ampX;
        b.cy = b.y - Math.sin(b.phase) * b.ampY;
      } else {
        b.phase += dt * b.speed;
        const targetX = b.cx + Math.cos(b.phase) * b.ampX + Math.sin(b.phase * 1.9 + b.i) * 20;
        const targetY = b.cy + Math.sin(b.phase) * b.ampY + Math.cos(b.phase * 1.5 + b.i) * 14;
        b.x += (targetX - b.x) * Math.min(1, dt * 3.5);
        b.y += (targetY - b.y) * Math.min(1, dt * 3.5);
      }

      if (width > 0 && height > 0) {
        const padX = Math.min(72, width * 0.2);
        b.x = Math.min(width - padX, Math.max(padX, b.x));
        b.y = Math.min(height - 135, Math.max(92, b.y));
      }

      // Soft blossom glow aura on hover
      if (b.glow > 0.02) {
        const rad = 52 * b.scale;
        const aura = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, rad);
        aura.addColorStop(0, `rgba(255, 246, 200, ${0.65 * b.glow})`);
        aura.addColorStop(1, "rgba(255, 246, 200, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drop shadow beneath flower
      ctx.fillStyle = "rgba(22, 40, 24, 0.24)";
      ctx.beginPath();
      ctx.arc(b.x + 2, b.y + 6, 17 * b.scale, 0, Math.PI * 2);
      ctx.fill();

      // Folk-art flower petals
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spin);
      const rPetal = 13 * b.scale;
      for (let p = 0; p < b.petals; p++) {
        const ang = (p / b.petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(rPetal * 0.72, 0, rPetal * 0.65, rPetal * 0.36, 0, 0, Math.PI * 2);
        ctx.fillStyle = petalColor;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 252, 240, 0.55)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // Golden flower center
      ctx.beginPath();
      ctx.arc(0, 0, 5.2 * b.scale, 0, Math.PI * 2);
      ctx.fillStyle = "#F4A261";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 2.5 * b.scale, 0, Math.PI * 2);
      ctx.fillStyle = "#FFF8E7";
      ctx.fill();
      ctx.restore();
    }

    function loop(now = 0) {
      if (!lastFrameRef.current) lastFrameRef.current = now;
      const dt = Math.min(0.05, (now - lastFrameRef.current) * 0.001);
      lastFrameRef.current = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);
      drawMeadowBackdrop();

      // Gentle drifting golden pollen motes
      pollenRef.current.forEach((pt) => {
        pt.y += pt.vy * dt;
        pt.x += Math.sin(t + pt.y * 0.02) * 8 * dt;
        if (pt.y < -10) {
          pt.y = height + 10;
          pt.x = Math.random() * width;
        }
        ctx.fillStyle = `rgba(255, 248, 210, ${pt.alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      });

      blossomsRef.current.forEach((b) => {
        b.hovered = hoveredRef.current === b.i || selectedRef.current === b.i;
        drawBlossom(b, t, dt);
      });

      blossomsRef.current.forEach((b, i) => {
        const el = badgeRefs.current[i];
        if (!el) return;
        const clampedLeft = Math.min(width - 66, Math.max(66, b.x));
        el.style.left = `${clampedLeft}px`;
        el.style.top = `${Math.max(76, b.y - 26)}px`;
        el.style.transform = "translate(-50%, -100%)";
        el.style.opacity = b.hovered ? "1" : "0.92";
        el.style.display = "block";
      });

      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("resize", resize);
      container.removeEventListener("mousemove", onMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleBadgeClick = (i: number, href: string) => () => {
    selectedRef.current = i;
    setTimeout(() => router.push(href), 280);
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
              className={`absolute z-20 inline-flex items-center gap-1.5 rounded-full border border-amber-50/50 bg-[#263C2B]/75 backdrop-blur-xl px-3.5 py-1.5 text-xs font-medium text-amber-50 shadow-[0_6px_20px_rgba(20,38,24,0.35)] transition-all duration-300 cursor-pointer select-none hover:border-white hover:bg-[#263C2B]/90 ${active ? "ring-1 ring-white/80" : ""}`}
              role="button"
              tabIndex={0}
              style={{ display: "none" }}
            >
              <span
                ref={(el) => { dotRefs.current[i] = el ?? null; }}
                className="w-2 h-2 rounded-full bg-[#F4A261]"
              />
              {route.name}
            </div>
          );
        })}
      </div>
    </div>
  );
}
