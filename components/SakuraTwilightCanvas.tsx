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

const LOTUS_PINKS = [
  "#F9A8D4",
  "#F472B6",
  "#FBCFE8",
  "#EC4899",
  "#F9A8D4",
  "#F5D0FE",
  "#FDA4AF",
];

const WATER_LOTUS_SPOTS = [
  { rx: 0.20, ry: 0.65 },
  { rx: 0.78, ry: 0.64 },
  { rx: 0.48, ry: 0.69 },
  { rx: 0.18, ry: 0.79 },
  { rx: 0.80, ry: 0.78 },
  { rx: 0.35, ry: 0.86 },
  { rx: 0.66, ry: 0.85 },
];

type LotusNode = {
  i: number;
  route: (typeof ROUTES)[number];
  rx: number;
  ry: number;
  phase: number;
  scale: number;
  glow: number;
  hovered: boolean;
};

type FallingPetal = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
};

type WaterRipple = { x: number; y: number; r: number; maxR: number; alpha: number };

// Deterministic pixel-cluster scatter for rich cherry blossom foliage
const PIXEL_CLUSTERS = Array.from({ length: 160 }, (_, idx) => {
  const a = (idx * 137.508 * Math.PI) / 180;
  const d = Math.sqrt((idx + 0.5) / 160);
  const colors = ["#FFF5F9", "#FBCFE8", "#F9A8D4", "#F472B6", "#DB2777", "#9D174D"];
  return {
    ox: Math.cos(a) * d,
    oy: Math.sin(a) * d * 0.58,
    w: 3 + (idx % 4),
    h: 2 + (idx % 3),
    color: colors[idx % colors.length],
  };
});

export default function SakuraTwilightCanvas({ backgroundOnly = false }: { backgroundOnly?: boolean }) {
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
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const lotusesRef = useRef<LotusNode[]>([]);
  const petalsRef = useRef<FallingPetal[]>([]);
  const ripplesRef = useRef<WaterRipple[]>([]);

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
    const mainCtx = canvas.getContext("2d")!;

    // Offscreen low-res pixel-art canvas scaled cleanly with nearest-neighbor (imageSmoothingEnabled = false)
    const pxCanvas = document.createElement("canvas");
    const ctx = pxCanvas.getContext("2d")!;
    const PX_H = 270;
    let PX_W = 480;

    let width = 0;
    let height = 0;
    let sceneW = 0;

    function resize() {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      sceneW = typeof window !== "undefined" ? Math.max(width, window.innerWidth) : width;
      const aspect = Math.max(0.5, sceneW / Math.max(1, height));
      PX_W = Math.max(240, Math.round(PX_H * aspect));

      pxCanvas.width = PX_W;
      pxCanvas.height = PX_H;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(sceneW * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${sceneW}px`;
      canvas.style.height = `${height}px`;
      mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mainCtx.imageSmoothingEnabled = false;
    }
    resize();
    window.addEventListener("resize", resize);

    let savedSpots = WATER_LOTUS_SPOTS;
    try {
      const raw = window.localStorage.getItem("planner2027_sakura_spots");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === ROUTES.length) savedSpots = parsed;
      }
    } catch {}

    lotusesRef.current = ROUTES.map((route, i) => ({
      i,
      route,
      rx: savedSpots[i]?.rx ?? WATER_LOTUS_SPOTS[i].rx,
      ry: savedSpots[i]?.ry ?? WATER_LOTUS_SPOTS[i].ry,
      phase: i * 1.1,
      scale: 0.96 + (i % 3) * 0.08,
      glow: 0,
      hovered: false,
    }));

    const petalColors = ["#FFF5F9", "#FBCFE8", "#F9A8D4", "#F472B6"];
    petalsRef.current = Array.from({ length: 55 }, (_, i) => ({
      x: (i * 37) % 480,
      y: (i * 23) % 190,
      vx: -3 + (i % 7),
      vy: 7 + (i % 6) * 1.4,
      phase: i * 0.8,
      color: petalColors[i % petalColors.length],
    }));

    const onMoveToggle = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      moveModeRef.current = Boolean(custom.detail);
    };
    const onContainerPointerDown = (e: PointerEvent) => {
      if (!moveModeRef.current) return;
      const rect = container.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const padX = Math.min(72, rect.width * 0.18);
      let closestIdx: number | null = null;
      let closestDist = 48;
      lotusesRef.current.forEach((l, idx) => {
        const lx = Math.min(rect.width - padX, Math.max(padX, rect.width * l.rx));
        const ly = Math.min(rect.height - 96, Math.max(rect.height * 0.58, rect.height * l.ry));
        const d = Math.hypot(px - lx, py - ly);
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
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const padX = Math.min(72, rect.width * 0.18);
        let found: number | null = null;
        let bestDist = 48;
        lotusesRef.current.forEach((l, idx) => {
          const lx = Math.min(rect.width - padX, Math.max(padX, rect.width * l.rx));
          const ly = Math.min(rect.height - 96, Math.max(rect.height * 0.58, rect.height * l.ry));
          const d = Math.hypot(px - lx, py - ly);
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
      l.rx = Math.min(0.88, Math.max(0.12, (e.clientX - rect.left) / rect.width));
      l.ry = Math.min(0.88, Math.max(0.58, (e.clientY - rect.top) / rect.height));
    };
    const onPointerUp = () => {
      if (draggingIdxRef.current !== null) {
        draggingIdxRef.current = null;
        const spots = lotusesRef.current.map((l) => ({ rx: l.rx, ry: l.ry }));
        window.localStorage.setItem("planner2027_sakura_spots", JSON.stringify(spots));
      }
    };

    window.addEventListener("garden:move-mode", onMoveToggle);
    container.addEventListener("pointerdown", onContainerPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    const stars = Array.from({ length: 90 }, (_, idx) => ({
      rx: ((idx * 73) % 100) / 100,
      ry: ((idx * 41) % 48) / 100,
      big: idx % 7 === 0,
      phase: idx * 0.8,
    }));

    function drawPixelMoon(mx: number, my: number, r: number) {
      const x0 = Math.round(mx);
      const y0 = Math.round(my);
      // Soft stepped twilight aura rings
      [
        [r + 22, "rgba(251, 207, 232, 0.08)"],
        [r + 12, "rgba(253, 242, 248, 0.16)"],
        [r + 5, "rgba(255, 251, 245, 0.28)"],
      ].forEach(([rad, col]) => {
        ctx.fillStyle = col as string;
        ctx.beginPath();
        ctx.arc(x0, y0, rad as number, 0, Math.PI * 2);
        ctx.fill();
      });

      // Pixel-stepped full moon disc
      for (let dy = -r; dy <= r; dy++) {
        const span = Math.floor(Math.sqrt(r * r - dy * dy));
        ctx.fillStyle = dy > r * 0.45 ? "#FDE68A" : "#FFFDF7";
        ctx.fillRect(x0 - span, y0 + dy, span * 2, 1);
      }
      // Subtle pixel lunar craters (inspired by image_aAjXvD)
      ctx.fillStyle = "rgba(219, 39, 119, 0.18)";
      ctx.fillRect(x0 - Math.round(r * 0.35), y0 + Math.round(r * 0.15), 5, 5);
      ctx.fillRect(x0 + Math.round(r * 0.12), y0 + Math.round(r * 0.32), 4, 4);
      ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
      ctx.fillRect(x0 - Math.round(r * 0.22), y0 - Math.round(r * 0.28), 7, 5);
      ctx.fillRect(x0 + Math.round(r * 0.2), y0 - Math.round(r * 0.1), 6, 6);
    }

    function drawJapaneseCastle(cx: number, baseY: number) {
      const x = Math.round(cx);
      const y = Math.round(baseY);
      // Stone foundation wall (ishigaki)
      ctx.fillStyle = "#26293A";
      ctx.beginPath();
      ctx.moveTo(x - 34, y);
      ctx.lineTo(x - 28, y - 16);
      ctx.lineTo(x + 28, y - 16);
      ctx.lineTo(x + 34, y);
      ctx.closePath();
      ctx.fill();

      // 4 tiered castle keeps with sweeping tiled roofs & warm lit shoji windows (inspired by image_OgHtaJ)
      const tiers = [
        { w: 52, h: 13, dy: -16 },
        { w: 40, h: 12, dy: -31 },
        { w: 28, h: 11, dy: -45 },
        { w: 18, h: 10, dy: -58 },
      ];
      tiers.forEach((tier, idx) => {
        const ty = y + tier.dy;
        // White plaster walls
        ctx.fillStyle = "#474B66";
        ctx.fillRect(x - Math.round(tier.w * 0.38), ty - tier.h, Math.round(tier.w * 0.76), tier.h);
        // Warm lit shoji windows
        ctx.fillStyle = "#FDE047";
        const winCols = idx === 0 ? [-12, -4, 4, 10] : idx === 1 ? [-8, 0, 7] : [-4, 3];
        winCols.forEach((wx) => {
          ctx.fillRect(x + wx, ty - tier.h + 4, 3, 4);
        });
        // Sweeping dark slate tiled roof with upturned eaves
        ctx.fillStyle = "#181B2C";
        ctx.beginPath();
        ctx.moveTo(x - Math.round(tier.w * 0.58), ty - tier.h + 1);
        ctx.quadraticCurveTo(x, ty - tier.h - 6, x + Math.round(tier.w * 0.58), ty - tier.h + 1);
        ctx.lineTo(x + Math.round(tier.w * 0.42), ty - tier.h - 5);
        ctx.quadraticCurveTo(x, ty - tier.h - 9, x - Math.round(tier.w * 0.42), ty - tier.h - 5);
        ctx.closePath();
        ctx.fill();
      });

      // Golden shachihoko roof finials on top ridge
      ctx.fillStyle = "#FBBF24";
      ctx.fillRect(x - 7, y - 73, 2, 4);
      ctx.fillRect(x + 5, y - 73, 2, 4);
    }

    function drawShrineHall(sx: number, baseY: number) {
      const x = Math.round(sx);
      const y = Math.round(baseY);
      ctx.fillStyle = "#2A2E42";
      ctx.fillRect(x - 28, y - 14, 56, 14);
      // Warm lantern windows
      ctx.fillStyle = "#FDE047";
      ctx.fillRect(x - 22, y - 9, 4, 5);
      ctx.fillRect(x + 18, y - 9, 4, 5);
      // Shrine entrance & white noren banner
      ctx.fillStyle = "#151826";
      ctx.fillRect(x - 8, y - 11, 16, 11);
      ctx.fillStyle = "#E2E8F0";
      ctx.fillRect(x - 7, y - 10, 14, 3);
      // Teal-slate shrine roof
      ctx.fillStyle = "#1B3B48";
      ctx.beginPath();
      ctx.moveTo(x - 34, y - 14);
      ctx.lineTo(x, y - 25);
      ctx.lineTo(x + 34, y - 14);
      ctx.closePath();
      ctx.fill();
    }

    function drawCrimsonBridge(bx: number, waterY: number) {
      const x = Math.round(bx);
      const y = Math.round(waterY);
      // Support pilings entering the water
      ctx.fillStyle = "#3B1219";
      [-22, -8, 8, 22].forEach((ox) => {
        ctx.fillRect(x + ox, y - 10, 2, 16);
      });
      // Crimson arched bridge deck & handrails (inspired by image_aAjXvD)
      ctx.strokeStyle = "#881337";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y + 14, 36, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();

      ctx.strokeStyle = "#F43F5E";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y + 8, 36, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();

      // Bridge railing posts
      ctx.fillStyle = "#FB7185";
      [-24, -12, 0, 12, 24].forEach((ox) => {
        const yArc = Math.round(y + 14 - Math.sqrt(Math.max(0, 36 * 36 - ox * ox)));
        ctx.fillRect(x + ox, yArc - 6, 1, 6);
      });
    }
    function drawPixelBlossomCluster(cx: number, cy: number, rx: number, ry: number) {
      PIXEL_CLUSTERS.forEach((c) => {
        const px = Math.round(cx + c.ox * rx);
        const py = Math.round(cy + c.oy * ry);
        ctx.fillStyle = c.color;
        ctx.fillRect(px, py, c.w, c.h);
      });
    }

    function drawPixelBonsai(bx: number, waterY: number, t: number) {
      const x = Math.round(bx);
      const y = Math.round(waterY - 4);
      // Cedar stand at the water's edge
      ctx.fillStyle = "#291512";
      ctx.fillRect(x - 26, y + 2, 52, 3);
      ctx.fillRect(x - 20, y + 5, 4, 6);
      ctx.fillRect(x + 16, y + 5, 4, 6);

      // Earthenware pot & green moss mound
      ctx.fillStyle = "#4A201E";
      ctx.fillRect(x - 16, y - 3, 32, 5);
      ctx.fillStyle = "#3F6236";
      ctx.fillRect(x - 14, y - 5, 28, 3);

      // Gnarled pixel bonsai trunk & branches
      ctx.strokeStyle = "#1F1112";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.bezierCurveTo(x - 10, y - 14, x + 12, y - 24, x - 3, y - 36);
      ctx.stroke();

      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - 2, y - 20);
      ctx.lineTo(x - 22, y - 30);
      ctx.moveTo(x + 2, y - 26);
      ctx.lineTo(x + 24, y - 34);
      ctx.stroke();

      const sway = Math.round(Math.sin(t * 1.4) * 1.2);
      drawPixelBlossomCluster(x + sway, y - 42, 34, 18);
    }

    function drawPixelBankTree(tx: number, baseY: number, scale: number, t: number) {
      const x = Math.round(tx);
      const y = Math.round(baseY);
      ctx.strokeStyle = "#1A0F12";
      ctx.lineWidth = Math.max(2, Math.round(4 * scale));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.round(2 * scale), y - Math.round(28 * scale));
      ctx.moveTo(x, y - Math.round(14 * scale));
      ctx.lineTo(x - Math.round(16 * scale), y - Math.round(25 * scale));
      ctx.moveTo(x, y - Math.round(18 * scale));
      ctx.lineTo(x + Math.round(18 * scale), y - Math.round(28 * scale));
      ctx.stroke();

      const sway = Math.round(Math.sin(t * 1.2 + tx * 0.05) * 1.2);
      drawPixelBlossomCluster(x + sway, y - Math.round(33 * scale), Math.round(32 * scale), Math.round(17 * scale));
    }

    function drawOverhangingBoughs(t: number) {
      const sway = Math.round(Math.sin(t * 1.1) * 1.5);
      // Upper-left & upper-right overhanging sakura branches framing the night sky (inspired by image_aAjXvD & image_wU-eS8)
      ctx.strokeStyle = "#160C12";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-4, 24);
      ctx.quadraticCurveTo(38, 30, 74, 18);
      ctx.moveTo(32, 26);
      ctx.lineTo(58, 42);
      ctx.stroke();
      drawPixelBlossomCluster(36 + sway, 22, 46, 22);
      drawPixelBlossomCluster(72 + sway, 16, 28, 14);
    }

    function drawPixelScene(t: number) {
      const waterY = Math.round(PX_H * 0.56);
      const leftPaneRatio = Math.min(1, width / Math.max(1, sceneW));
      const paneW = Math.round(PX_W * leftPaneRatio);

      // Clear offscreen pixel layer to transparent so smooth full-res sky/water gradients show cleanly underneath
      ctx.clearRect(0, 0, PX_W, PX_H);

      // Crisp 1px & 2px twinkling pixel stars
      stars.forEach((st) => {
        const on = Math.sin(t * 2.4 + st.phase) > -0.35;
        if (!on) return;
        ctx.fillStyle = st.big ? "#FFFBEB" : "rgba(255, 250, 240, 0.72)";
        const sx = Math.round(PX_W * st.rx);
        const sy = Math.round(PX_H * st.ry);
        ctx.fillRect(sx, sy, st.big ? 2 : 1, st.big ? 2 : 1);
      });

      // Dramatic full moon positioned on the right (behind right panel, revealed when panel is hidden!)
      const moonX = PX_W > paneW + 30 ? paneW + Math.round((PX_W - paneW) * 0.56) : Math.round(PX_W * 0.82);
      const moonY = Math.round(PX_H * 0.24);
      drawPixelMoon(moonX, moonY, 28);

      // Layered pixel mountains & pine ridge silhouettes
      ctx.fillStyle = "#111430";
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.lineTo(0, Math.round(PX_H * 0.38));
      ctx.lineTo(Math.round(PX_W * 0.22), Math.round(PX_H * 0.27));
      ctx.lineTo(Math.round(PX_W * 0.48), Math.round(PX_H * 0.39));
      ctx.lineTo(Math.round(PX_W * 0.76), Math.round(PX_H * 0.26));
      ctx.lineTo(PX_W, Math.round(PX_H * 0.36));
      ctx.lineTo(PX_W, waterY);
      ctx.closePath();
      ctx.fill();

      // Japanese Shrine on left, Grand Japanese Castle on right, plus castle on right continuation
      drawShrineHall(Math.round(paneW * 0.28), waterY - 4);
      drawJapaneseCastle(Math.round(paneW * 0.76), waterY - 4);
      if (PX_W > paneW + 30) {
        drawJapaneseCastle(paneW + Math.round((PX_W - paneW) * 0.32), waterY - 4);
      }

      // Subtle, soft water shimmer beneath moon & bonsai (without harsh striped lines)
      const bonsaiX = Math.round(paneW * 0.50);
      for (let row = 0; row < 14; row++) {
        const ry = waterY + 5 + row * 7;
        const wave = Math.round(Math.sin(t * 2.0 + row * 0.7) * 3);
        const moonSpan = Math.max(4, Math.round(20 - row * 1.1));
        ctx.fillStyle = `rgba(255, 251, 235, ${Math.max(0.02, 0.14 - row * 0.009)})`;
        ctx.fillRect(moonX - moonSpan + wave, ry, moonSpan * 2, 1);

        const pinkSpan = Math.max(3, Math.round(15 - row * 0.9));
        ctx.fillStyle = `rgba(244, 114, 182, ${Math.max(0.02, 0.11 - row * 0.007)})`;
        ctx.fillRect(bonsaiX - pinkSpan - wave, ry, pinkSpan * 2, 1);
      }

      // Dark mossy shoreline embankment & rocks
      ctx.fillStyle = "#0F1E24";
      ctx.fillRect(0, waterY - 5, PX_W, 7);
      ctx.fillStyle = "#1E3A2F";
      for (let rx = 4; rx < PX_W; rx += 14) {
        ctx.fillRect(rx, waterY - 6, 8, 2);
      }

      // Flanking cherry blossom trees, crimson arched bridge, overhanging boughs & center bonsai
      drawPixelBankTree(Math.round(paneW * 0.13), waterY - 4, 1.0, t);
      drawCrimsonBridge(Math.round(paneW * 0.82), waterY - 2);
      drawPixelBankTree(Math.round(paneW * 0.92), waterY - 4, 0.92, t);
      if (PX_W > paneW + 30) {
        drawPixelBankTree(paneW + Math.round((PX_W - paneW) * 0.18), waterY - 4, 1.0, t);
        drawPixelBankTree(paneW + Math.round((PX_W - paneW) * 0.84), waterY - 4, 0.95, t);
      }
      drawPixelBonsai(bonsaiX, waterY, t);
      drawOverhangingBoughs(t);
    }
    function resolveLotusColor(idx: number, t: number): string {
      const cfg = themeRef.current;
      if (cfg.mode === "default") return LOTUS_PINKS[idx % LOTUS_PINKS.length];
      return resolveKoiColor(cfg, idx, t);
    }

    // 32x25 exact pixel-art lotus on green lily pad sprite
    // . = transparent, O = dark outline, L = light petal, M = mid petal (customizable), D = deep shade,
    // Y = golden stamen, R = coral stamen tip, K = dark pad outline, G = emerald pad, H = bright pad highlight
    // 40x28 exact pixel-art replica of reference lotus on split emerald lily pad
    // O = dark magenta-brown outline, L = pale blossom highlight, M = mid pink petal (customizable),
    // D = deep rose petal fold, Y = bright yellow stamen, R = orange-red stamen tip,
    // K = dark forest pad outline, G = emerald lily pad, H = lime pad highlight
    // 64x48 hand-built lotus sprite: layered stepped petals, arched golden stamens and lily pad.
    // . transparent; O petal outline; P petal base; L highlight; M/S/D pink folds;
    // Y/R yellow-orange center; K/G/H/T layered lily-pad greens.
    const LOTUS_SPRITE = [
      "............................OOOOOOOO............................",
      "............................OPLLLLPO............................",
      "............................OLLLLPLO............................",
      "........................OOOOLLLLPLLLOOOO........................",
      "........................OPPLLLLPLLLLPLLO........................",
      "........................OMLLLLPLLLLPLLLO........................",
      "........................OPLLLPLLLLPLLLLO........................",
      ".................OOO.OOOPPLLPLLLLPLLLLPPOOOOOO..................",
      "...............OOPPPOOPPPPLPLLLLPLLLLPLPPMOPPPOO................",
      "..............OPPPPPPOPPPMPLLLLPLLLLPLLMPPOPPPPPO...............",
      "..............OPPPPPPOMMPPLLLLPLLLLPLLLPPPOPPPPPO...............",
      "..............OPPPPMMOPPPPLLLPLLLLPLLLLPPPOPPMMPO...............",
      "..............OPMMPPPOPPPPPPPMMPPPPPPPPPPPOMPPPPO...............",
      "..............OPPPPPPOPPPPMMPPPPPPPPPPPMMPOPPPPPO...............",
      "........OOO..OPPPPPPPRRMYYPPPYYYYYYPMMPYYORRPPPPPO..OOO.........",
      "......OOMPPOOPPPPPPPMRROYYPPPYYYYYYPPPPYYPRRPPMMPPOOPPPOO.......",
      ".....OPPPPPOPPPPPMMPPRRPYYPPPYYYYYYPPPPYYPRRMPPPPPPOPPPPMO......",
      ".....OPPPPPPOPMMPPPPPRRPYYPMMPYYYYYPPPPYYMRRPPPPPPOPPMMPPO......",
      ".....OPPPPPMOPPPPPPPPPRRMYYPPPPPPPPPPMYYPRRPPPPPPPOMPPPPPO......",
      ".OOOOPPPMMPPOPPPPPPPPMRRPYYOPPPPPPMMOOYYPRRPPPPMMPOPPPPPPPOOOO..",
      ".OPPPMMPPPPPPOPPPPMMPPRRPPYYOPPMMPPOPYYPPRRPMMPPPOPPPPPPPMMPPO..",
      ".OMMPPPPPPPPPOPMMPPPPPPRRPYY.OPPPPOOPYYPRRMPPPPPPOPPPPMMPPPPPO..",
      ".OPPPPPPPPPPMMOPPPPPPRPPRROYY.OPPO..YYMRRPRPPPPPOPPMMPPPPPPPPO..",
      ".OPPPPPPPMMPPPPOPPPPPPRORR...YYOO.YY.OPRRRPPPPPOMMPPPPPPPPPPPO..",
      ".OPPPPMMPPPPPPPPOPPMMOORPRR...........RRROOPPMOPPPPPPPPPPPMMPO..",
      ".OPMMPPPPPPPPPPPMOOOOPPPPPORR.OOOO..RRPPPPMOOOPPPPPPPPPMMPPPPO..",
      "..OPPPPPPPPPPMMPPPPOPPPPPPMOOOPPPPOOOPPMMPPPOPPPPPPPMMPPPPPPO...",
      "...OPPPPPPMMPPPPPPPOPPPMMPPPPPPPPPPPMMPPPPPPOPPPPMMPPPPPPPPO....",
      "....OPPMMPPPPPPPPPOPMMPPPPPPPPPPPMMPPPPPPPPPOPMMPPPPPPPPPPO.....",
      "....OMMMPPPPPMMPPMOPMMPPPPPMMPMMPPMMPPPPPMMMMOPPMMPPPPPMMMO.....",
      "....OMMPPPPPMMMMPOPMMPPPPPMMMPPPPMMPPPPPMMPPPOPMMPPPPMMMPPO.....",
      ".....OPPPPPMMPPPPOMMPPLPMMMPLPPPMMLPPMMMLPPPOPMMPPMMPMMPPO......",
      ".....OPPMMMMPSPPPMOPPMMSMLPPSPPLMSMMPLMMPPPSOMMMMPPPMMPPPO......",
      "......OSPMMPSPPPMMOMPPSMMPPSPPMMMPPPPMMPPPSOMMPSPPPMMPPPO.......",
      "......KOMMPSPPPMMPPOPSMMPPSPMMMSPPPPMMPPPMOMMPSPPPMMPPMO........",
      ".....KHHOPSPMMMMPPPOOMMPPMMPMMSPPPPMMPMMSPOOPSPPPMMMMPOKKK......",
      "...KKGGGGOOOOMMPPOOKOMMMSPPMMSPPPPMMMPPSPOKKOOPPMMOOOOGGGGK.....",
      "..KGGGGGGGGHHOOOOGGGKOPSPPMMSPPPMMMPPPSPOGGGGHOOOOGGGGGGGGGK....",
      "..KGGGGGGHHGGGGGGGGGGGOPPMMSPMMPMMPPPSPOGGGHHGGGGGGGGGGGGGGGK...",
      "..KGGGGHHGGGGGGGGGGGGGGOOMMMPPPMMPPPSPMOGHHGGGGGGGGGGGGGGGHHGK..",
      "..KGGHHGGGGGGGGGGGGGGGHHGOPPPPMMPPPSMMOHHGGGGGGGGGGGGGGGHHGGGK..",
      "..KHHGGGGGGGGGGGGGGGHHGGGGOPPMMPPMMPMOHGGGGGGGGGGGGGGGHHGGGGGK..",
      "..KHHHHHHHHHHHHHHHHHHHHHHHHOOMMMPSPOOHHHHHHHHHHHHHHHHHHHHHHHHK..",
      "..KGGGGGGGGGGGGGHHGGGGGGGGGGGOPPSPOGGGGGGGGGGGGGGGHHGGGGGGGGGK..",
      "...KTTTTTTTTTTHHTTTTTTTTTTTTTTOSPOTTTTTTTTTTTTTTHHTTTTTTTTTTK...",
      "....KKTTTTTTHHTTTTTTTTTTTTTTTHHOOTTTTTTTTTTTTTHHTTTTTTTTTTKK....",
      "......KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK......",
      "................................................................",
    ];

    function shadeHex(hex: string, factor: number): string {
      const clean = hex.replace("#", "");
      if (clean.length !== 6) return hex;
      const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
      const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
      const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
      return `rgb(${r},${g},${b})`;
    }

    function drawPixelLotus(l: LotusNode, t: number, dt: number) {
      if (backgroundOnly) return;
      const midColor = resolveLotusColor(l.i, t);
      const dotEl = dotRefs.current[l.i];
      if (dotEl) {
        dotEl.style.backgroundColor = midColor;
        dotEl.style.boxShadow = `0 0 8px ${midColor}`;
      }

      l.glow += ((l.hovered ? 1 : 0) - l.glow) * Math.min(1, dt * 7);

      const scaleX = PX_W / Math.max(1, sceneW);
      const scaleY = PX_H / Math.max(1, height);
      const padX = Math.min(72, width * 0.18);
      const screenLx = Math.min(width - padX, Math.max(padX, width * l.rx));
      const screenLy = Math.min(height - 96, Math.max(height * 0.58, height * l.ry)) + Math.sin(t * 1.6 + l.phase) * 3;

      const lx = Math.round(screenLx * scaleX);
      const ly = Math.round(screenLy * scaleY);

      if (l.glow > 0.05) {
        ctx.fillStyle = `rgba(251, 207, 232, ${0.34 * l.glow})`;
        ctx.beginPath();
        ctx.arc(lx, ly - 4, 20, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft water shadow under lily pad
      ctx.fillStyle = "rgba(3, 7, 18, 0.5)";
      ctx.fillRect(lx - 16, ly + 6, 32, 3);

      const palette: Record<string, string> = {
        // Fixed reference-art colors keep the default blossom faithful;
        // the theme color still controls the mid-pink folds.
        O: "#E94E70",
        P: "#F9D8E2",
        L: "#FFF0F3",
        M: midColor,
        S: shadeHex(midColor, 0.88),
        D: shadeHex(midColor, 0.70),
        Y: "#FFDC1A",
        R: "#FF8500",
        K: "#17472A",
        G: "#39BD3D",
        H: "#63D44A",
        T: "#236D38",
      };

      const spriteW = LOTUS_SPRITE[0]?.length ?? 64;
      const spriteH = LOTUS_SPRITE.length;
      const spCanvas = document.createElement("canvas");
      spCanvas.width = spriteW;
      spCanvas.height = spriteH;
      const spCtx = spCanvas.getContext("2d")!;

      for (let r = 0; r < spriteH; r++) {
        const row = LOTUS_SPRITE[r];
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch === ".") continue;
          const col = palette[ch];
          if (!col) continue;
          spCtx.fillStyle = col;
          spCtx.fillRect(c, r, 1, 1);
        }
      }

      const drawW = Math.round(spriteW * 0.62);
      const drawH = Math.round(spriteH * 0.62);
      const startX = lx - Math.floor(drawW / 2);
      const startY = ly - drawH + 6;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spCanvas, startX, startY, drawW, drawH);

      // Position route badge cleanly above the scaled lotus crown
      const el = badgeRefs.current[l.i];
      if (el) {
        const clampedLeft = Math.min(width - 66, Math.max(66, screenLx));
        el.style.left = `${clampedLeft}px`;
        el.style.top = `${Math.max(76, screenLy - 38)}px`;
        el.style.transform = "translate(-50%, -100%)";
        el.style.opacity = l.hovered ? "1" : "0.95";
        el.style.display = "block";
      }
    }

    function loop(now = 0) {
      if (!lastFrameRef.current) lastFrameRef.current = now;
      const dt = Math.min(0.05, (now - lastFrameRef.current) * 0.001);
      lastFrameRef.current = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, PX_W, PX_H);
      drawPixelScene(t);

      // Pixel sakura petals drifting down into the water & creating stepped ripples
      const waterY = Math.round(PX_H * 0.57);
      petalsRef.current.forEach((pt) => {
        pt.x += (pt.vx + Math.sin(t * 1.6 + pt.phase) * 5) * dt;
        pt.y += pt.vy * dt;
        if (pt.y > waterY + ((pt.phase * 17) % 65)) {
          ripplesRef.current.push({ x: Math.round(pt.x), y: Math.round(pt.y), r: 1, maxR: 8, alpha: 0.45 });
          pt.y = 14 + (pt.phase * 11) % 55;
          pt.x = (pt.x + 73) % PX_W;
        }
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 1);
      });

      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rp = ripplesRef.current[i];
        rp.r += 5 * dt;
        rp.alpha -= 0.35 * dt;
        if (rp.r >= rp.maxR || rp.alpha <= 0.02) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        const rw = Math.round(rp.r);
        ctx.fillStyle = `rgba(251, 207, 232, ${rp.alpha})`;
        ctx.fillRect(rp.x - rw, rp.y, rw * 2, 1);
      }

      lotusesRef.current.forEach((l) => {
        l.hovered =
          hoveredRef.current === l.i ||
          selectedRef.current === l.i ||
          (moveModeRef.current && (moveHoverIdxRef.current === l.i || draggingIdxRef.current === l.i));
        drawPixelLotus(l, t, dt);
      });

      // Draw silky smooth full-resolution twilight sky & water gradients first (no banding lines)
      const splitY = Math.round(height * 0.56);
      mainCtx.clearRect(0, 0, sceneW, height);

      const smoothSky = mainCtx.createLinearGradient(0, 0, 0, splitY);
      smoothSky.addColorStop(0, "#070919");
      smoothSky.addColorStop(0.55, "#15193B");
      smoothSky.addColorStop(0.85, "#2C1D4D");
      smoothSky.addColorStop(1, "#4C1D4B");
      mainCtx.fillStyle = smoothSky;
      mainCtx.fillRect(0, 0, sceneW, splitY);

      const smoothWater = mainCtx.createLinearGradient(0, splitY, 0, height);
      smoothWater.addColorStop(0, "#102147");
      smoothWater.addColorStop(0.5, "#0B1736");
      smoothWater.addColorStop(1, "#060D21");
      mainCtx.fillStyle = smoothWater;
      mainCtx.fillRect(0, splitY, sceneW, height - splitY);

      // Blit crisp pixel-art castle, bonsai, trees & scaled 64x48 lotuses on top
      mainCtx.imageSmoothingEnabled = false;
      mainCtx.drawImage(pxCanvas, 0, 0, sceneW, height);

      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("garden:move-mode", onMoveToggle);
      container.removeEventListener("pointerdown", onContainerPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleBadgeClick = (i: number, href: string) => () => {
    if (moveModeRef.current || draggedMovedRef.current) {
      draggedMovedRef.current = false;
      return;
    }
    selectedRef.current = i;
    setTimeout(() => router.push(href), 260);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ imageRendering: "pixelated" }}
        className="fixed inset-0 w-full h-full block z-0 pointer-events-none"
      />
      {!backgroundOnly && (
      <div className="absolute inset-0 w-full h-full pointer-events-auto">
        {ROUTES.map((route, i) => {
          const active = pathname === route.href;
          return (
            <div
              key={route.href}
              ref={(el) => { badgeRefs.current[i] = el ?? null; }}
              onMouseEnter={() => { hoveredRef.current = i; }}
              onMouseLeave={() => { if (hoveredRef.current === i) hoveredRef.current = null; }}
              onPointerDown={() => { if (moveModeRef.current) { draggingIdxRef.current = i; draggedMovedRef.current = false; } }}
              onClick={handleBadgeClick(i, route.href)}
              onKeyDown={(e) => { if (e.key === "Enter") handleBadgeClick(i, route.href)(); }}
              className={`absolute z-20 inline-flex items-center gap-1.5 rounded-full border border-pink-200/50 bg-[#231538]/85 backdrop-blur-xl px-3.5 py-1.5 text-xs font-medium text-pink-50 shadow-[0_6px_20px_rgba(12,8,28,0.45)] transition-colors duration-300 cursor-pointer select-none hover:border-white hover:bg-[#2E1B4A]/95 ${active ? "ring-1 ring-white/85" : ""}`}
              role="button"
              tabIndex={0}
              style={{ display: "none" }}
            >
              <span
                ref={(el) => { dotRefs.current[i] = el ?? null; }}
                className="w-2 h-2 rounded-full bg-[#F9A8D4]"
              />
              {route.name}
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
}
