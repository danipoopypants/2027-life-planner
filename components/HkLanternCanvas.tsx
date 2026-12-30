"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { DEFAULT_KOI_THEME, KoiThemeConfig, loadKoiTheme, resolveKoiColor } from "@/lib/koiTheme";

const DAY_START = 12;
const DAY_END = 17;

type Shape = "palace" | "round" | "stripe" | "diamond" | "star";

const ROUTES: { name: string; href: string; shape: Shape; color: string }[] = [
  { name: "Goals", href: "/goals", shape: "star", color: "#F59E0B" },
  { name: "Study Hub", href: "/study", shape: "palace", color: "#DC2626" },
  { name: "Planner", href: "/planner", shape: "stripe", color: "#2563EB" },
  { name: "Habits", href: "/habits", shape: "round", color: "#EF4444" },
  { name: "Health", href: "/gym", shape: "diamond", color: "#0D9488" },
  { name: "My Resources", href: "/resources", shape: "palace", color: "#15803D" },
  { name: "Journal", href: "/journal", shape: "round", color: "#DB2777" },
  { name: "Meetings", href: "/meetings", shape: "diamond", color: "#0284C7" },
];

const SPOTS = [
  { rx: 0.14, ry: 0.25 }, { rx: 0.32, ry: 0.3 }, { rx: 0.5, ry: 0.32 }, { rx: 0.68, ry: 0.3 },
  { rx: 0.86, ry: 0.25 }, { rx: 0.26, ry: 0.53 }, { rx: 0.50, ry: 0.55 }, { rx: 0.74, ry: 0.53 },
];
const STORE_KEY = "planner2027_hk_lantern_spots";
const SW = 21;
const SH = 34;
const PX_H = 360;

const BG_COLORS = ["#DC2626", "#F97316", "#FBBF24", "#2563EB", "#DB2777", "#0D9488", "#7C3AED"];
const BG_SHAPES: Shape[] = ["round", "stripe", "diamond", "round", "palace", "stripe", "star"];

export type HkSkyMode = "auto" | "light" | "dark";
export const HK_SKY_MODE_KEY = "planner2027_hk_sky_mode";

export function loadHkSkyMode(): HkSkyMode {
  if (typeof window === "undefined") return "auto";
  const v = window.localStorage.getItem(HK_SKY_MODE_KEY);
  return v === "light" || v === "dark" || v === "auto" ? v : "auto";
}

const isDayNow = (mode: HkSkyMode) => {
  if (mode === "light") return true;
  if (mode === "dark") return false;
  const h = new Date().getHours();
  return h >= DAY_START && h < DAY_END;
};

const cache = new Map<string, HTMLCanvasElement>();

function sprite(shape: Shape, color: string, lit: boolean): HTMLCanvasElement {
  const key = `${shape}|${color}|${lit}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size > 200) cache.clear();
  const c = document.createElement("canvas");
  c.width = SW;
  c.height = SH;
  const g = c.getContext("2d")!;
  const r = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const paper = lit ? "#FFF3B0" : "#EFE6D2";
  const gold = lit ? "#FFD35A" : "#B98B2E";
  const row = (y: number, half: number, col: string) => r(10 - half, y, half * 2 + 1, 1, col);

  r(10, 0, 1, 5, "#1F1A24");
  if (shape === "round") {
    [4, 7, 8, 9, 10, 10, 10, 10, 9, 8, 7, 4].forEach((h, i) => {
      row(7 + i, h, color);
      if (lit) row(7 + i, Math.max(0, h - 5), i > 2 && i < 9 ? "#FFD35A" : "#FB923C");
    });
    [-6, 0, 6].forEach((dx) => r(10 + dx, 9, 1, 8, gold));
    r(6, 5, 9, 2, gold);
    r(6, 19, 9, 2, gold);
  } else if (shape === "palace") {
    row(5, 3, gold);
    row(6, 6, color);
    row(7, 10, color);
    r(0, 5, 1, 2, color);
    r(20, 5, 1, 2, color);
    r(2, 8, 17, 14, color);
    [[3, 4], [8, 5], [14, 4]].forEach(([x, w]) => {
      r(x, 9, w, 12, paper);
      r(x + 1, 12, w - 2, 1, color);
      r(x + Math.floor(w / 2), 14, 1, 4, color);
      r(x + 1, 18, w - 2, 1, color);
    });
    row(22, 10, color);
    for (let x = 1; x < 20; x += 3) r(x, 23, 2, 1, gold);
  } else if (shape === "stripe") {
    r(5, 5, 11, 2, gold);
    for (let y = 7; y < 23; y++) row(y, 7, (y - 7) % 4 < 2 ? color : paper);
    r(5, 23, 11, 1, gold);
    r(4, 7, 1, 16, "rgba(0,0,0,0.2)");
  } else if (shape === "diamond") {
    for (let i = 0; i < 19; i++) {
      const h = i < 9 ? i + 1 : 19 - i;
      row(5 + i, h, i < 9 ? color : paper);
      r(10, 5 + i, h + 1, 1, i < 9 ? paper : color);
    }
    r(10, 5, 1, 19, gold);
  } else {
    for (let i = -9; i <= 9; i++) {
      const a = Math.abs(i);
      row(14 + i, a > 5 ? (9 - a) >> 1 : 9 - a, paper);
    }
    r(0, 14, 21, 1, paper);
    [[4, 8], [15, 8], [4, 19], [15, 19]].forEach(([x, y]) => r(x, y, 2, 2, paper));
    r(8, 12, 5, 5, color);
    r(9, 13, 3, 3, gold);
  }
  const top = shape === "palace" ? 24 : shape === "round" ? 21 : 24;
  if (shape === "star" || shape === "stripe") {
    for (let x = 6; x <= 14; x += 2) r(x, top, 1, 7 + (x % 4), color);
  } else {
    r(10, top, 1, 3, gold);
    r(9, top + 3, 3, 7, shape === "palace" ? gold : color);
  }
  if (!lit) {
    g.globalCompositeOperation = "source-atop";
    r(0, 0, SW, SH, "rgba(90,100,120,0.22)");
  }
  cache.set(key, c);
  return c;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, rad: number, a: number) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
  g.addColorStop(0, `rgba(255,205,90,${a})`);
  g.addColorStop(1, "rgba(255,120,40,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
}

function paintStreet(ctx: CanvasRenderingContext2D, W: number, cx: number, day: boolean) {
  const hz = Math.round(PX_H * 0.7);
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  (day ? ["#5FB0EE", "#7CC1F2", "#9DD3F5", "#C4E6F6", "#E8F4F0"] : ["#070A1F", "#0D102C", "#161539", "#271A45", "#43224E"])
    .forEach((c, i) => box(0, (i * hz) / 5, W, hz / 5 + 1, c));
  if (!day) for (let i = 0; i < 60; i++) box((i * 79) % W, (i * 37) % (PX_H * 0.3), 1, 1, "#FFF6DC");

  for (let i = -5; i <= 5; i++) {
    const x = cx + i * 17;
    const h = 60 + ((i * i * 37 + 41) % 70);
    box(x - 7, hz - h, 14, h, day ? "#8FA9C4" : "#1D1C3F");
    for (let y = hz - h + 4; y < hz - 4; y += 5)
      for (let dx = -5; dx < 5; dx += 4)
        if ((y + dx + i) % 3) box(x + dx, y, 2, 2, day ? "#C9DCEC" : "#F6D77A");
  }

  const walls = day
    ? ["#E9B8A0", "#A9CDB8", "#F0D9A0", "#C9B4D6", "#D98F7E", "#9FC0D9"]
    : ["#3A2137", "#1F2C3C", "#3B2A2C", "#2A2245", "#3D1C2A", "#1E2942"];
  const half = Math.max(cx, W - cx);
  for (let x = 0; x < W; x++) {
    const s = Math.abs(x - cx) / half;
    if (s < 0.1) continue;
    const depth = 1 / s;
    const b = Math.floor(depth * 2.2) + (x < cx ? 0 : 3);
    const roof = hz - s * (200 + ((b * 53) % 60));
    const base = hz + s * (PX_H - hz) * 0.72;
    const h = base - roof;
    const u = (depth * 9) % 1;
    box(x, roof, 1, h, walls[b % walls.length]);
    box(x, roof, 1, Math.max(1, 3 * s), day ? "#7A5C58" : "#0E0B18");
    for (let f = 0; f < 5; f++) {
      const y = roof + h * (0.07 + f * 0.155);
      if (u > 0.2 && u < 0.7) {
        const on = (Math.floor(depth * 9) + f * 3) % 4 !== 0;
        box(x, y, 1, h * 0.08, day ? "#4F6E8C" : on ? "#FFD56B" : "#15101F");
        if (u > 0.43 && u < 0.49) box(x, y, 1, h * 0.08, day ? "#EDE6D6" : "#4A2A28");
      }
      box(x, y + h * 0.095, 1, Math.max(1, h * 0.012), day ? "#8C6F66" : "#120D1C");
    }
    box(x, base - h * 0.14, 1, h * 0.14, day ? "#6B4A45" : u < 0.8 ? "#FFB04A" : "#241522");
    box(x, base - h * 0.17, 1, h * 0.04, (depth * 27) % 1 < 0.5 ? "#C73B3B" : day ? "#F4EBD8" : "#8A6E66");
    box(x, base, 1, PX_H - base, day ? "#A9A6A4" : "#4A2F36");
  }
  for (let y = hz; y < PX_H; y++) {
    const k = (y - hz) / (PX_H - hz);
    box(cx - 8 - k * half * 0.75, y, 16 + k * half * 1.5, 1, day ? "#8D8B90" : k < 0.35 ? "#8A5238" : k < 0.65 ? "#633A36" : "#432833");
    if (Math.floor(Math.sqrt(k) * 14) % 2) box(cx - 1, y, 1 + k * 4, 1, day ? "#F3EFE2" : "#FFD98A");
  }
  const signs: [number, number, string, string][] = [
    [-0.62, 0.62, "#D62F4B", "灣仔"], [0.58, 0.58, "#14866D", "茶餐廳"],
    [-0.34, 0.34, "#C9821B", "麵家"], [0.3, 0.3, "#2356B8", "藥房"],
  ];
  signs.forEach(([off, s, col, text]) => {
    const size = Math.max(8, Math.round(s * 22));
    const x = Math.round(cx + off * half);
    const y = Math.round(hz - s * 120);
    if (!day) glow(ctx, x, y + (size * text.length) / 2, size * 2, 0.45);
    box(x - size / 2 - 2, y - 2, size + 4, size * text.length + 4, day ? "#F4EBD8" : "#FFE7A8");
    box(x - size / 2 - 1, y - 1, size + 2, size * text.length + 2, col);
    ctx.fillStyle = "#FFF8E6";
    ctx.font = `bold ${size}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    [...text].forEach((ch, i) => ctx.fillText(ch, x, y + i * size));
  });
}

const WALKERS = Array.from({ length: 34 }, (_, i) => ({
  s: 0.12 + (((i * 37) % 34) / 34) * 0.88,
  lane: ((i * 61) % 100) / 100,
  speed: (i % 2 ? 1 : -1) * (0.012 + (i % 5) * 0.004),
  coat: BG_COLORS[(i * 3) % BG_COLORS.length],
})).sort((a, b) => a.s - b.s);

function paintPeople(ctx: CanvasRenderingContext2D, W: number, cx: number, t: number, day: boolean) {
  const hz = PX_H * 0.7;
  WALKERS.forEach((p, i) => {
    const lane = (((p.lane + t * p.speed) % 1) + 1) % 1;
    const u = Math.max(1, Math.round(p.s * 3));
    const x = Math.round(cx + (lane - 0.5) * p.s * W * 0.9);
    const foot = Math.round(hz + p.s * (PX_H - hz) * 0.96);
    const step = Math.floor(t * 4 + i) % 2;
    const px = (dx: number, dy: number, w: number, h: number, c: string) => {
      ctx.fillStyle = c;
      ctx.fillRect(x + dx * u, foot + dy * u, w * u, h * u);
    };
    px(-2 + step, -4, 1, 4, "#1D1A26");
    px(1 - step, -4, 1, 4, "#1D1A26");
    px(-2, -10, 4, 6, day ? p.coat : "#2A2033");
    px(-1, -13, 3, 3, day ? "#E8B894" : "#3A2630");
    px(-1, -14, 3, 1, "#1D1A26");
    if (!day) px(p.speed > 0 ? 1 : -2, -10, 1, 6, "#FFB04A");
  });
}

function paintBackgroundLanterns(ctx: CanvasRenderingContext2D, W: number, cx: number, t: number, day: boolean) {
  for (let row = 0; row < 7; row++) {
    const s = 0.28 + row * 0.12;
    const scale = row < 2 ? 0.35 + row * 0.1 : 0.5 + (row - 2) * 0.1;
    const w = SW * scale;
    const h = SH * scale;
    const y = PX_H * 0.54 * (1 - s) + 4;
    const span = W * Math.min(1, 0.35 + s);
    const wireY = (x: number) => y + Math.sin(Math.max(0, Math.min(1, (x - cx) / span + 0.5)) * Math.PI) * 10 * s;
    ctx.fillStyle = day ? "#3E3548" : "#0A0812";
    for (let x = cx - span / 2; x < cx + span / 2; x++) ctx.fillRect(Math.round(x), Math.round(wireY(x)), 1, 1);
    const n = Math.max(3, Math.floor(span / (w * (day ? 1.9 : 1.25))));
    for (let i = 0; i < n; i++) {
      const x = cx - span / 2 + ((i + 0.5) * span) / n + Math.sin(t * 1.3 + i + row) * 1.2;
      const k = (i * 3 + row * 5) % BG_COLORS.length;
      const ly = wireY(x) + (day ? 0 : ((i * 7 + row) % 3) * 3 * s);
      if (!day) glow(ctx, x, ly + h * 0.4, w, 0.3);
      ctx.drawImage(sprite(BG_SHAPES[k], BG_COLORS[(k + row) % BG_COLORS.length], !day), Math.round(x - w / 2), Math.round(ly), Math.round(w), Math.round(h));
      if (!day) {
        ctx.fillStyle = (i + Math.floor(t * 2)) % 4 ? "#FFE9A0" : "#FFFFFF";
        ctx.fillRect(Math.round(x + w * 0.7), Math.round(wireY(x + w * 0.7) + 2 + (i % 3) * 3), 1, 2);
      }
    }
  }
}

export default function HkLanternCanvas({ backgroundOnly = false }: { backgroundOnly?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const themeRef = useRef<KoiThemeConfig>(DEFAULT_KOI_THEME);
  const skyModeRef = useRef<HkSkyMode>("auto");
  const hoveredRef = useRef<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  const moveModeRef = useRef(false);
  const dragRef = useRef<number | null>(null);
  const movedRef = useRef(false);

  useEffect(() => {
    themeRef.current = loadKoiTheme();
    skyModeRef.current = loadHkSkyMode();
    const onTheme = (e: Event) => {
      themeRef.current = (e as CustomEvent<KoiThemeConfig>).detail || loadKoiTheme();
    };
    const onSkyMode = (e: Event) => {
      const custom = e as CustomEvent<HkSkyMode>;
      skyModeRef.current = custom.detail || loadHkSkyMode();
    };
    window.addEventListener("koi:theme-updated", onTheme);
    window.addEventListener("hk:sky-mode-updated", onSkyMode);
    return () => {
      window.removeEventListener("koi:theme-updated", onTheme);
      window.removeEventListener("hk:sky-mode-updated", onSkyMode);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const main = canvas.getContext("2d")!;
    const px = document.createElement("canvas");
    const bg = document.createElement("canvas");
    const ctx = px.getContext("2d")!;
    const bgCtx = bg.getContext("2d")!;
    let width = 0, height = 0, sceneW = 0, W = 480;
    let bgKey = "";

    let spots = SPOTS.map((s) => ({ ...s }));
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null");
      if (Array.isArray(saved) && saved.length === ROUTES.length) spots = saved;
    } catch {}
    const custom = () => spots.some((s, i) => s.rx !== SPOTS[i].rx || s.ry !== SPOTS[i].ry);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      const nextHeight = rect.height;
      const nextSceneW = Math.max(width, window.innerWidth);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.floor(nextSceneW * dpr);
      const targetH = Math.floor(nextHeight * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH || nextSceneW !== sceneW || nextHeight !== height) {
        height = nextHeight;
        sceneW = nextSceneW;
        W = Math.max(160, Math.round((PX_H * sceneW) / height));
        px.width = bg.width = W;
        px.height = bg.height = PX_H;
        canvas.width = targetW;
        canvas.height = targetH;
        canvas.style.width = `${sceneW}px`;
        canvas.style.height = `${height}px`;
        main.setTransform(dpr, 0, 0, dpr, 0, 0);
        bgKey = "";
      }
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener("resize", resize);

    const pos = (i: number) => {
      const pad = Math.min(68, width * 0.14);
      const stagger = width < 600 && !custom() && i < 5 && i % 2 ? 0.11 : 0;
      return {
        x: Math.min(width - pad, Math.max(pad, width * spots[i].rx)),
        y: Math.min(height - 130, Math.max(90, height * (spots[i].ry + stagger))),
      };
    };

    const onMoveToggle = (e: Event) => {
      moveModeRef.current = Boolean((e as CustomEvent<boolean>).detail);
    };
    const onMove = (e: PointerEvent) => {
      const i = dragRef.current;
      if (i === null) return;
      const rect = container.getBoundingClientRect();
      movedRef.current = true;
      spots[i] = {
        rx: Math.min(0.9, Math.max(0.1, (e.clientX - rect.left) / rect.width)),
        ry: Math.min(0.82, Math.max(0.16, (e.clientY - rect.top) / rect.height)),
      };
    };
    const onUp = () => {
      if (dragRef.current === null) return;
      dragRef.current = null;
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(spots));
      } catch {}
    };
    window.addEventListener("garden:move-mode", onMoveToggle);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const renderFrame = (now = performance.now()) => {
      if (!width) return;
      const t = still ? 0 : now / 1000;
      const day = isDayNow(skyModeRef.current);
      const cx = Math.round((W * Math.min(1, width / sceneW)) / 2);
      if (bgKey !== `${day}|${W}|${cx}`) {
        bgKey = `${day}|${W}|${cx}`;
        paintStreet(bgCtx, W, cx, day);
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bg, 0, 0);
      paintPeople(ctx, W, cx, t, day);
      paintBackgroundLanterns(ctx, W, cx, t, day);

      if (!backgroundOnly) {
        const kx = W / sceneW;
        const ky = PX_H / height;
        const scale = width < 600 ? 1 : 2;
        const cfg = themeRef.current;
        ROUTES.forEach((route, i) => {
          const active = hoveredRef.current === i || selectedRef.current === i || dragRef.current === i;
          const p = pos(i);
          const sway = Math.sin(t * 1.8 + i * 1.15) * (active ? 2.5 : 1);
          const x = Math.round(p.x * kx + sway);
          const y = Math.round(p.y * ky);
          const w = SW * scale;
          const h = SH * scale;
          const color = cfg.mode === "default" ? route.color : resolveKoiColor(cfg, i, t);
          ctx.fillStyle = day ? "#3E3548" : "#0A0812";
          ctx.fillRect(x, 0, 1, y - h / 2);
          if (!day || active) glow(ctx, x, y - 3, w * (active ? 1.6 : 1.3), active ? 0.8 : 0.6);
          ctx.drawImage(sprite(route.shape, color, !day || active), Math.round(x - w / 2), Math.round(y - h / 2), w, h);

          const el = nodeRefs.current[i];
          if (el) {
            el.style.display = "flex";
            el.style.left = `${p.x}px`;
            el.style.top = `${p.y - h / 2 / ky}px`;
            (el.firstElementChild as HTMLElement).style.height = `${h / ky}px`;
            (el.firstElementChild as HTMLElement).style.width = `${w / kx}px`;
          }
        });
      }
      main.imageSmoothingEnabled = false;
      main.drawImage(px, 0, 0, sceneW, height);
    };
    const loop = (now = 0) => {
      renderFrame(now);
      raf = requestAnimationFrame(loop);
    };
    renderFrame(performance.now());
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("garden:move-mode", onMoveToggle);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [backgroundOnly]);

  const open = (i: number, href: string) => {
    if (moveModeRef.current || movedRef.current) {
      movedRef.current = false;
      return;
    }
    selectedRef.current = i;
    setTimeout(() => router.push(href), 240);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <canvas ref={canvasRef} style={{ imageRendering: "pixelated" }} className="fixed inset-0 block z-0 pointer-events-none" />
      {!backgroundOnly && (
        <div className="absolute inset-0">
          {ROUTES.map((route, i) => (
            <div
              key={route.href}
              ref={(el) => { nodeRefs.current[i] = el; }}
              role="link"
              tabIndex={0}
              aria-current={pathname === route.href ? "page" : undefined}
              onMouseEnter={() => { hoveredRef.current = i; }}
              onMouseLeave={() => { hoveredRef.current = null; }}
              onFocus={() => { hoveredRef.current = i; }}
              onBlur={() => { hoveredRef.current = null; }}
              onPointerDown={() => {
                movedRef.current = false;
                if (moveModeRef.current) dragRef.current = i;
              }}
              onClick={() => open(i, route.href)}
              onKeyDown={(e) => { if (e.key === "Enter") open(i, route.href); }}
              style={{ display: "none" }}
              className="group absolute z-20 -translate-x-1/2 flex-col items-center gap-1 cursor-pointer select-none touch-none outline-none"
            >
              <span className="block" />
              <span className={`whitespace-nowrap border-2 bg-[#8F1D2C] px-2 py-0.5 text-xs font-bold text-amber-50 shadow-[3px_3px_0_rgba(20,8,20,0.6)] group-hover:bg-[#B3263A] group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-white ${pathname === route.href ? "border-white" : "border-amber-300"}`}>
                {route.name}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
