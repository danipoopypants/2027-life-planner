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
  { rx: 0.20, ry: 0.63 },
  { rx: 0.78, ry: 0.62 },
  { rx: 0.48, ry: 0.67 },
  { rx: 0.18, ry: 0.78 },
  { rx: 0.80, ry: 0.77 },
  { rx: 0.35, ry: 0.85 },
  { rx: 0.66, ry: 0.84 },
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
  rot: number;
  vrot: number;
  size: number;
  color: string;
};

type Firefly = { x: number; y: number; phase: number; speed: number; r: number };
type WaterRipple = { x: number; y: number; r: number; maxR: number; alpha: number };

const CANOPY_STIPPLES = Array.from({ length: 135 }, (_, idx) => {
  const angle = (idx * 137.508 * Math.PI) / 180;
  const dist = Math.sqrt((idx + 0.5) / 135);
  const shades = ["#FFF1F7", "#FBCFE8", "#F9A8D4", "#F472B6", "#DB2777", "#BE185D"];
  return {
    ox: Math.cos(angle) * dist,
    oy: Math.sin(angle) * dist * 0.62,
    r: 0.08 + ((idx * 19) % 10) * 0.011,
    color: shades[idx % shades.length],
    highlight: idx % 4 === 0,
  };
});

export default function SakuraTwilightCanvas() {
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
  const firefliesRef = useRef<Firefly[]>([]);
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
    const ctx = canvas.getContext("2d")!;
    let dpr = window.devicePixelRatio || 1;
    let width = 0;
    let height = 0;
    let sceneW = 0;

    function resize() {
      const rect = container.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;
      width = rect.width;
      height = rect.height;
      sceneW = typeof window !== "undefined" ? Math.max(width, window.innerWidth) : width;
      canvas.width = Math.max(1, Math.floor(sceneW * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${sceneW}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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

    const petalShades = ["#FFF0F6", "#FBCFE8", "#F9A8D4", "#F472B6"];
    petalsRef.current = Array.from({ length: 48 }, () => ({
      x: Math.random() * Math.max(420, sceneW),
      y: Math.random() * Math.max(500, height * 0.72),
      vx: -6 + Math.random() * 16,
      vy: 12 + Math.random() * 16,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 2.2,
      size: 2.8 + Math.random() * 3,
      color: petalShades[Math.floor(Math.random() * petalShades.length)],
    }));

    firefliesRef.current = Array.from({ length: 28 }, (_, idx) => ({
      x: Math.random() * Math.max(420, sceneW),
      y: height * (0.34 + Math.random() * 0.45),
      phase: idx * 0.7,
      speed: 0.8 + Math.random() * 0.9,
      r: 1.4 + Math.random() * 1.8,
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
        const ly = Math.min(rect.height - 96, Math.max(rect.height * 0.56, rect.height * l.ry));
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
          const ly = Math.min(rect.height - 96, Math.max(rect.height * 0.56, rect.height * l.ry));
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
      l.ry = Math.min(0.88, Math.max(0.56, (e.clientY - rect.top) / rect.height));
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
    const stars = Array.from({ length: 85 }, (_, idx) => ({
      rx: ((idx * 73) % 100) / 100,
      ry: ((idx * 37) % 44) / 100,
      r: 0.6 + (idx % 3) * 0.55,
      twinkle: idx * 0.9,
    }));

    function drawTexturedMoon(mx: number, my: number, r: number) {
      ctx.save();
      const halo = ctx.createRadialGradient(mx, my, r * 0.4, mx, my, r * 3.6);
      halo.addColorStop(0, "rgba(255, 252, 245, 0.95)");
      halo.addColorStop(0.28, "rgba(186, 230, 253, 0.42)");
      halo.addColorStop(0.58, "rgba(244, 114, 182, 0.18)");
      halo.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, r * 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.clip();

      const disc = ctx.createRadialGradient(mx - r * 0.25, my - r * 0.25, r * 0.1, mx, my, r);
      disc.addColorStop(0, "#FFFFFF");
      disc.addColorStop(0.65, "#F1F5F9");
      disc.addColorStop(1, "#CBD5E1");
      ctx.fillStyle = disc;
      ctx.fillRect(mx - r, my - r, r * 2, r * 2);

      ctx.fillStyle = "rgba(148, 163, 184, 0.24)";
      [
        [-0.25, -0.18, 0.28],
        [0.18, -0.28, 0.22],
        [0.24, 0.16, 0.30],
        [-0.14, 0.28, 0.20],
        [-0.42, 0.08, 0.16],
      ].forEach(([ox, oy, cr]) => {
        ctx.beginPath();
        ctx.arc(mx + ox * r, my + oy * r, cr * r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    function drawLantern(lx: number, ly: number, scale: number, t: number) {
      const flicker = 0.88 + Math.sin(t * 5 + lx) * 0.12;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(scale, scale);

      const aura = ctx.createRadialGradient(0, 8, 2, 0, 8, 34 * flicker);
      aura.addColorStop(0, "rgba(254, 240, 138, 0.85)");
      aura.addColorStop(0.45, "rgba(245, 158, 11, 0.35)");
      aura.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 8, 34 * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#1E1B18";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(0, 0);
      ctx.stroke();

      ctx.fillStyle = "#FEF08A";
      ctx.strokeStyle = "#92400E";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-5, 0, 10, 14, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#1C1917";
      ctx.fillRect(-6, -1, 12, 2);
      ctx.fillRect(-6, 13, 12, 2);
      ctx.restore();
    }

    function drawPagodaAndPavilion(px: number, py: number, s: number, t: number) {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(s, s);
      for (let tier = 0; tier < 4; tier++) {
        const w = 64 - tier * 10;
        const y = -tier * 22;
        ctx.fillStyle = "#14102B";
        ctx.fillRect(-w * 0.34, y - 15, w * 0.68, 15);
        ctx.fillStyle = "rgba(254, 240, 138, 0.85)";
        ctx.fillRect(-w * 0.16, y - 11, w * 0.32, 7);
        ctx.fillStyle = "#0D0A21";
        ctx.beginPath();
        ctx.moveTo(-w * 0.68, y - 13);
        ctx.quadraticCurveTo(0, y - 24, w * 0.68, y - 13);
        ctx.lineTo(w * 0.46, y - 20);
        ctx.quadraticCurveTo(0, y - 29, -w * 0.46, y - 20);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "#0D0A21";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -88);
      ctx.lineTo(0, -110);
      ctx.stroke();
      drawLantern(-28, -10, 0.72, t);
      drawLantern(28, -10, 0.72, t);
      ctx.restore();
    }

    function drawArchedBridge(bx: number, by: number, s: number) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(s, s);
      ctx.strokeStyle = "#3B1F1D";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 30, 62, Math.PI * 1.16, Math.PI * 1.84);
      ctx.stroke();

      ctx.strokeStyle = "#9A4E40";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 17, 62, Math.PI * 1.16, Math.PI * 1.84);
      ctx.stroke();

      [-40, -20, 0, 20, 40].forEach((ox) => {
        const yOff = Math.sqrt(Math.max(0, 62 * 62 - ox * ox));
        ctx.beginPath();
        ctx.moveTo(ox, 30 - yOff);
        ctx.lineTo(ox, 14 - yOff);
        ctx.stroke();
      });
      ctx.restore();
    }
    function drawPainterlyCanopy(cx: number, cy: number, rx: number, ry: number) {
      const backGlow = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx * 1.15);
      backGlow.addColorStop(0, "rgba(244, 114, 182, 0.42)");
      backGlow.addColorStop(1, "rgba(244, 114, 182, 0)");
      ctx.fillStyle = backGlow;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();

      CANOPY_STIPPLES.forEach((st) => {
        const px = cx + st.ox * rx;
        const py = cy + st.oy * ry;
        const rad = rx * st.r;
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
        if (st.highlight) {
          ctx.fillStyle = "rgba(255, 250, 253, 0.55)";
          ctx.beginPath();
          ctx.arc(px - rad * 0.25, py - rad * 0.25, rad * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    function drawCenterBonsai(bx: number, by: number, scale: number, t: number) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(scale, scale);

      const benchGrad = ctx.createLinearGradient(-76, 12, 76, 20);
      benchGrad.addColorStop(0, "#2B1814");
      benchGrad.addColorStop(0.5, "#4A2B23");
      benchGrad.addColorStop(1, "#261511");
      ctx.fillStyle = benchGrad;
      ctx.fillRect(-76, 12, 152, 8);
      ctx.fillRect(-58, 20, 13, 18);
      ctx.fillRect(45, 20, 13, 18);

      ctx.fillStyle = "#3E221E";
      ctx.beginPath();
      ctx.moveTo(-50, -6);
      ctx.lineTo(50, -6);
      ctx.lineTo(40, 12);
      ctx.lineTo(-40, 12);
      ctx.closePath();
      ctx.fill();

      const mossGrad = ctx.createLinearGradient(0, -14, 0, -4);
      mossGrad.addColorStop(0, "#65A34E");
      mossGrad.addColorStop(1, "#2D4F2E");
      ctx.fillStyle = mossGrad;
      ctx.beginPath();
      ctx.ellipse(0, -6, 46, 9, 0, Math.PI, 0);
      ctx.fill();

      ctx.lineCap = "round";
      ctx.strokeStyle = "#2A1714";
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(-28, -30, 32, -56, -8, -88);
      ctx.stroke();

      ctx.strokeStyle = "#5C3A31";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-2, -8);
      ctx.bezierCurveTo(-26, -30, 30, -56, -8, -86);
      ctx.stroke();

      ctx.strokeStyle = "#2A1714";
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(-6, -48);
      ctx.quadraticCurveTo(-40, -60, -62, -78);
      ctx.moveTo(4, -64);
      ctx.quadraticCurveTo(42, -74, 64, -90);
      ctx.moveTo(-8, -88);
      ctx.quadraticCurveTo(8, -108, 26, -118);
      ctx.stroke();

      const sway = Math.sin(t * 1.4) * 2.2;
      drawPainterlyCanopy(sway, -106, 92, 50);
      drawLantern(-54 + sway * 0.6, -64, 0.78, t);
      drawLantern(56 + sway * 0.6, -74, 0.78, t);
      ctx.restore();
    }

    function drawBankSakuraTree(tx: number, ty: number, scale: number, t: number) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(scale, scale);
      ctx.strokeStyle = "#241312";
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(-10, -34, 4, -74);
      ctx.moveTo(-2, -38);
      ctx.lineTo(-36, -66);
      ctx.moveTo(2, -46);
      ctx.lineTo(38, -72);
      ctx.stroke();
      const sway = Math.sin(t * 1.2 + tx * 0.01) * 2.5;
      drawPainterlyCanopy(sway, -80, 78, 44);
      drawLantern(-32 + sway * 0.5, -52, 0.72, t);
      ctx.restore();
    }

    function drawShorelineRocks(waterY: number) {
      const rocks = [
        [0.08, 18, 9],
        [0.12, 13, 7],
        [0.37, 16, 8],
        [0.63, 15, 8],
        [0.85, 20, 10],
        [0.92, 14, 7],
      ];
      rocks.forEach(([rx, rw, rh]) => {
        const x = width * rx;
        const y = waterY - 2;
        ctx.fillStyle = "#1E293B";
        ctx.beginPath();
        ctx.ellipse(x, y, rw, rh, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#3F6243";
        ctx.beginPath();
        ctx.ellipse(x - rw * 0.15, y - rh * 0.45, rw * 0.55, rh * 0.35, 0, Math.PI, 0);
        ctx.fill();
      });
    }

    function drawTwilightBackdrop(t: number) {
      const waterY = height * 0.54;

      const sky = ctx.createLinearGradient(0, 0, 0, waterY);
      sky.addColorStop(0, "#07091E");
      sky.addColorStop(0.48, "#1A1B4B");
      sky.addColorStop(0.82, "#311E54");
      sky.addColorStop(1, "#4A235A");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, sceneW, waterY);

      ctx.fillStyle = "rgba(196, 181, 253, 0.08)";
      [
        [0.22, 0.18, 120, 22],
        [0.64, 0.15, 150, 26],
        [0.42, 0.26, 130, 20],
      ].forEach(([cx, cy, rw, rh]) => {
        ctx.beginPath();
        ctx.ellipse(sceneW * cx + Math.sin(t * 0.2) * 12, height * cy, rw, rh, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      stars.forEach((st) => {
        const a = 0.3 + Math.sin(t * 2.2 + st.twinkle) * 0.4;
        ctx.fillStyle = `rgba(255, 250, 245, ${Math.max(0.1, a)})`;
        ctx.beginPath();
        ctx.arc(sceneW * st.rx, height * st.ry, st.r, 0, Math.PI * 2);
        ctx.fill();
      });

      const bonsaiX = width * 0.50;
      const topMist = ctx.createRadialGradient(bonsaiX, height * 0.26, 8, bonsaiX, height * 0.26, 165);
      topMist.addColorStop(0, "rgba(253, 242, 248, 0.35)");
      topMist.addColorStop(0.5, "rgba(244, 114, 182, 0.14)");
      topMist.addColorStop(1, "rgba(244, 114, 182, 0)");
      ctx.fillStyle = topMist;
      ctx.beginPath();
      ctx.arc(bonsaiX, height * 0.26, 165, 0, Math.PI * 2);
      ctx.fill();

      const sideMoonX = sceneW > width + 80 ? width + (sceneW - width) * 0.58 : sceneW * 0.84;
      const sideMoonY = height * 0.21;
      drawTexturedMoon(sideMoonX, sideMoonY, 54);

      ctx.fillStyle = "#16153A";
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.lineTo(0, height * 0.36);
      ctx.quadraticCurveTo(sceneW * 0.24, height * 0.24, sceneW * 0.52, height * 0.37);
      ctx.quadraticCurveTo(sceneW * 0.78, height * 0.25, sceneW, height * 0.35);
      ctx.lineTo(sceneW, waterY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#10112E";
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.lineTo(0, height * 0.42);
      ctx.quadraticCurveTo(sceneW * 0.36, height * 0.35, sceneW * 0.68, height * 0.43);
      ctx.quadraticCurveTo(sceneW * 0.88, height * 0.37, sceneW, height * 0.42);
      ctx.lineTo(sceneW, waterY);
      ctx.closePath();
      ctx.fill();

      drawPagodaAndPavilion(width * 0.30, waterY - 14, 0.78, t);
      drawPagodaAndPavilion(width * 0.72, waterY - 12, 0.68, t);
      if (sceneW > width + 80) {
        drawPagodaAndPavilion(width + (sceneW - width) * 0.34, waterY - 14, 0.82, t);
      }

      const waterGrad = ctx.createLinearGradient(0, waterY, 0, height);
      waterGrad.addColorStop(0, "#1A1B47");
      waterGrad.addColorStop(0.45, "#111A3B");
      waterGrad.addColorStop(1, "#090F24");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterY, sceneW, height - waterY);

      for (let r = 0; r < 16; r++) {
        const ry = waterY + 12 + r * 20;
        const rw = Math.max(10, 48 - r * 2.2 + Math.sin(t * 2 + r) * 9);
        ctx.fillStyle = `rgba(255, 250, 240, ${0.24 - r * 0.012})`;
        ctx.beginPath();
        ctx.ellipse(sideMoonX, ry, rw, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();

        const bw = Math.max(8, 38 - r * 1.6 + Math.cos(t * 2.2 + r) * 7);
        ctx.fillStyle = `rgba(244, 114, 182, ${0.22 - r * 0.011})`;
        ctx.beginPath();
        ctx.ellipse(bonsaiX, ry, bw, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "#162629";
      ctx.beginPath();
      ctx.moveTo(0, waterY - 16);
      ctx.quadraticCurveTo(sceneW * 0.25, waterY + 6, sceneW * 0.5, waterY - 6);
      ctx.quadraticCurveTo(sceneW * 0.78, waterY - 16, sceneW, waterY + 4);
      ctx.lineTo(sceneW, waterY + 14);
      ctx.lineTo(0, waterY + 14);
      ctx.closePath();
      ctx.fill();

      drawShorelineRocks(waterY);
      drawBankSakuraTree(width * 0.14, waterY - 6, 0.90, t);
      drawArchedBridge(width * 0.80, waterY - 8, 0.88);
      drawBankSakuraTree(width * 0.88, waterY - 4, 0.84, t);
      if (sceneW > width + 80) {
        drawBankSakuraTree(width + (sceneW - width) * 0.22, waterY - 6, 0.90, t);
        drawBankSakuraTree(width + (sceneW - width) * 0.82, waterY - 4, 0.85, t);
      }
      drawCenterBonsai(bonsaiX, waterY - 8, Math.min(1.08, Math.max(0.76, width / 660)), t);
    }
    function resolveLotusColor(idx: number, t: number): string {
      const cfg = themeRef.current;
      if (cfg.mode === "default") return LOTUS_PINKS[idx % LOTUS_PINKS.length];
      return resolveKoiColor(cfg, idx, t);
    }

    function drawFloatingLotus(l: LotusNode, t: number, dt: number) {
      const petalColor = resolveLotusColor(l.i, t);
      const dotEl = dotRefs.current[l.i];
      if (dotEl) {
        dotEl.style.backgroundColor = petalColor;
        dotEl.style.boxShadow = `0 0 8px ${petalColor}`;
      }

      l.glow += ((l.hovered ? 1 : 0) - l.glow) * Math.min(1, dt * 7);

      const padX = Math.min(72, width * 0.18);
      const lx = Math.min(width - padX, Math.max(padX, width * l.rx));
      const baseLy = Math.min(height - 96, Math.max(height * 0.56, height * l.ry));
      const ly = baseLy + Math.sin(t * 1.6 + l.phase) * 3.2;

      if (l.glow > 0.02) {
        const rad = 56 * l.scale;
        const aura = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
        aura.addColorStop(0, `rgba(251, 207, 232, ${0.72 * l.glow})`);
        aura.addColorStop(1, "rgba(251, 207, 232, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(lx, ly, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      const s = l.scale * (1 + l.glow * 0.1);
      ctx.save();
      ctx.translate(lx, ly + 4 * s);
      ctx.fillStyle = "rgba(6, 10, 24, 0.42)";
      ctx.beginPath();
      ctx.ellipse(0, 5, 26 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      const padGrad = ctx.createRadialGradient(-4, -2, 2, 0, 0, 24 * s);
      padGrad.addColorStop(0, "#FCE7F3");
      padGrad.addColorStop(0.55, "#F472B6");
      padGrad.addColorStop(1, "#9D174D");
      ctx.fillStyle = padGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 23 * s, 0.25, Math.PI * 1.92);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 245, 250, 0.65)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(lx, ly);
      const outerAngles = [-0.95, -0.55, -0.2, 0.2, 0.55, 0.95];
      outerAngles.forEach((ang) => {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -8.5 * s, 4.4 * s, 11 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = petalColor;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 250, 253, 0.7)";
        ctx.lineWidth = 0.85;
        ctx.stroke();
        ctx.restore();
      });

      const midAngles = [-0.45, -0.15, 0.15, 0.45];
      midAngles.forEach((ang) => {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -8 * s, 3.8 * s, 10 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#FBCFE8";
        ctx.fill();
        ctx.restore();
      });

      const innerAngles = [-0.22, 0, 0.22];
      innerAngles.forEach((ang) => {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -7.5 * s, 3.2 * s, 9 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#FFF5F9";
        ctx.fill();
        ctx.restore();
      });

      ctx.beginPath();
      ctx.arc(0, -4.5 * s, 3.2 * s, 0, Math.PI * 2);
      ctx.fillStyle = "#FBBF24";
      ctx.fill();
      ctx.restore();

      const el = badgeRefs.current[l.i];
      if (el) {
        const clampedLeft = Math.min(width - 66, Math.max(66, lx));
        el.style.left = `${clampedLeft}px`;
        el.style.top = `${Math.max(76, ly - 23)}px`;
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

      ctx.clearRect(0, 0, sceneW, height);
      drawTwilightBackdrop(t);

      firefliesRef.current.forEach((ff) => {
        const fx = ff.x + Math.sin(t * ff.speed + ff.phase) * 18;
        const fy = ff.y + Math.cos(t * ff.speed * 0.8 + ff.phase) * 10;
        const pulse = 0.45 + Math.sin(t * 3.2 + ff.phase) * 0.45;
        const glow = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, ff.r * 5);
        glow.addColorStop(0, `rgba(254, 249, 195, ${pulse})`);
        glow.addColorStop(1, "rgba(254, 249, 195, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, ff.r * 5, 0, Math.PI * 2);
        ctx.fill();
      });

      const waterY = height * 0.56;
      petalsRef.current.forEach((pt) => {
        pt.x += (pt.vx + Math.sin(t * 1.5 + pt.y * 0.02) * 14) * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vrot * dt;

        if (pt.y > waterY + ((pt.size * 18) % Math.max(60, height * 0.32))) {
          ripplesRef.current.push({ x: pt.x, y: pt.y, r: 1.5, maxR: 20, alpha: 0.45 });
          pt.y = height * (0.14 + Math.random() * 0.25);
          pt.x = Math.random() * sceneW;
        }

        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rp = ripplesRef.current[i];
        rp.r += 14 * dt;
        rp.alpha -= 0.38 * dt;
        if (rp.r >= rp.maxR || rp.alpha <= 0.02) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = `rgba(251, 207, 232, ${rp.alpha})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.38, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      lotusesRef.current.forEach((l) => {
        l.hovered =
          hoveredRef.current === l.i ||
          selectedRef.current === l.i ||
          (moveModeRef.current && (moveHoverIdxRef.current === l.i || draggingIdxRef.current === l.i));
        drawFloatingLotus(l, t, dt);
      });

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
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full block z-0 pointer-events-none" />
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
              className={`absolute z-20 inline-flex items-center gap-1.5 rounded-full border border-pink-200/50 bg-[#231538]/80 backdrop-blur-xl px-3.5 py-1.5 text-xs font-medium text-pink-50 shadow-[0_6px_20px_rgba(12,8,28,0.45)] transition-colors duration-300 cursor-pointer select-none hover:border-white hover:bg-[#2E1B4A]/95 ${active ? "ring-1 ring-white/85" : ""}`}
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
    </div>
  );
}
