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
  { rx: 0.22, ry: 0.62 },
  { rx: 0.77, ry: 0.61 },
  { rx: 0.48, ry: 0.66 },
  { rx: 0.20, ry: 0.76 },
  { rx: 0.79, ry: 0.75 },
  { rx: 0.36, ry: 0.84 },
  { rx: 0.65, ry: 0.83 },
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

type WaterRipple = { x: number; y: number; r: number; maxR: number; alpha: number };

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
      scale: 0.94 + (i % 3) * 0.08,
      glow: 0,
      hovered: false,
    }));

    const petalShades = ["#F9A8D4", "#FBCFE8", "#F472B6", "#FDF2F8"];
    petalsRef.current = Array.from({ length: 42 }, () => ({
      x: Math.random() * Math.max(420, sceneW),
      y: Math.random() * Math.max(500, height * 0.72),
      vx: -8 + Math.random() * 18,
      vy: 14 + Math.random() * 18,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 2.4,
      size: 3.2 + Math.random() * 3.2,
      color: petalShades[Math.floor(Math.random() * petalShades.length)],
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
    const stars = Array.from({ length: 65 }, (_, idx) => ({
      rx: ((idx * 73) % 100) / 100,
      ry: ((idx * 37) % 44) / 100,
      r: 0.7 + (idx % 3) * 0.55,
      twinkle: idx * 0.9,
    }));

    function drawPagoda(px: number, py: number, s: number) {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(s, s);
      for (let tier = 0; tier < 3; tier++) {
        const w = 54 - tier * 10;
        const y = -tier * 24;
        ctx.fillStyle = "#181333";
        ctx.fillRect(-w * 0.34, y - 16, w * 0.68, 16);
        ctx.fillStyle = "rgba(253, 224, 130, 0.78)";
        ctx.fillRect(-w * 0.14, y - 12, w * 0.28, 8);
        ctx.fillStyle = "#120E29";
        ctx.beginPath();
        ctx.moveTo(-w * 0.65, y - 14);
        ctx.quadraticCurveTo(0, y - 24, w * 0.65, y - 14);
        ctx.lineTo(w * 0.45, y - 21);
        ctx.quadraticCurveTo(0, y - 29, -w * 0.45, y - 21);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "#120E29";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -72);
      ctx.lineTo(0, -92);
      ctx.stroke();
      ctx.restore();
    }

    function drawArchedBridge(bx: number, by: number, s: number) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(s, s);
      ctx.strokeStyle = "#4A2C2A";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 26, 56, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      ctx.strokeStyle = "#8C4A3E";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 14, 56, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      [-36, -18, 0, 18, 36].forEach((ox) => {
        const yOff = Math.sqrt(Math.max(0, 56 * 56 - ox * ox));
        ctx.beginPath();
        ctx.moveTo(ox, 26 - yOff);
        ctx.lineTo(ox, 12 - yOff);
        ctx.stroke();
      });
      ctx.restore();
    }

    function drawSakuraCanopy(cx: number, cy: number, rx: number, ry: number, seed: number) {
      const clusters = [
        [0, 0, 1.0],
        [-0.55, 0.12, 0.78],
        [0.58, 0.10, 0.80],
        [-0.28, -0.35, 0.72],
        [0.30, -0.32, 0.74],
        [-0.78, 0.28, 0.55],
        [0.80, 0.26, 0.58],
      ];
      clusters.forEach(([ox, oy, mult], i) => {
        const gx = cx + ox * rx;
        const gy = cy + oy * ry;
        const rad = rx * 0.48 * mult;
        const grad = ctx.createRadialGradient(gx - rad * 0.2, gy - rad * 0.2, rad * 0.1, gx, gy, rad);
        grad.addColorStop(0, (i + seed) % 2 === 0 ? "#FBCFE8" : "#F9A8D4");
        grad.addColorStop(0.65, "#F472B6");
        grad.addColorStop(1, "rgba(190, 24, 93, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy, rad, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function drawCenterBonsai(bx: number, by: number, scale: number, t: number) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(scale, scale);

      ctx.fillStyle = "#2E1C18";
      ctx.fillRect(-68, 12, 136, 8);
      ctx.fillRect(-52, 20, 12, 16);
      ctx.fillRect(40, 20, 12, 16);

      ctx.fillStyle = "#4A2C2A";
      ctx.beginPath();
      ctx.moveTo(-46, -6);
      ctx.lineTo(46, -6);
      ctx.lineTo(38, 12);
      ctx.lineTo(-38, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#4D7C47";
      ctx.beginPath();
      ctx.ellipse(0, -6, 42, 8, 0, Math.PI, 0);
      ctx.fill();

      ctx.strokeStyle = "#3B231E";
      ctx.lineCap = "round";
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(-24, -28, 28, -54, -8, -82);
      ctx.stroke();

      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-6, -46);
      ctx.quadraticCurveTo(-36, -58, -54, -74);
      ctx.moveTo(4, -62);
      ctx.quadraticCurveTo(38, -72, 56, -86);
      ctx.moveTo(-8, -82);
      ctx.quadraticCurveTo(6, -102, 22, -110);
      ctx.stroke();

      const sway = Math.sin(t * 1.4) * 2.5;
      drawSakuraCanopy(sway, -104, 76, 42, 1);
      ctx.restore();
    }

    function drawBankSakuraTree(tx: number, ty: number, scale: number, t: number) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(scale, scale);
      ctx.strokeStyle = "#2B1918";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(-8, -32, 4, -70);
      ctx.moveTo(-2, -36);
      ctx.lineTo(-32, -62);
      ctx.moveTo(2, -44);
      ctx.lineTo(34, -68);
      ctx.stroke();
      const sway = Math.sin(t * 1.2 + tx * 0.01) * 3;
      drawSakuraCanopy(sway, -76, 68, 38, 2);
      ctx.restore();
    }

    function drawTwilightBackdrop(t: number) {
      const waterY = height * 0.54;

      const sky = ctx.createLinearGradient(0, 0, 0, waterY);
      sky.addColorStop(0, "#0B0C24");
      sky.addColorStop(0.55, "#231A46");
      sky.addColorStop(1, "#3B2254");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, sceneW, waterY);

      stars.forEach((st) => {
        const a = 0.35 + Math.sin(t * 2.2 + st.twinkle) * 0.35;
        ctx.fillStyle = `rgba(255, 248, 240, ${Math.max(0.1, a)})`;
        ctx.beginPath();
        ctx.arc(sceneW * st.rx, height * st.ry, st.r, 0, Math.PI * 2);
        ctx.fill();
      });

      const bonsaiX = width * 0.50;
      const topMoonY = height * 0.14;
      const topGlow = ctx.createRadialGradient(bonsaiX, topMoonY, 4, bonsaiX, topMoonY, 85);
      topGlow.addColorStop(0, "rgba(255, 250, 240, 0.92)");
      topGlow.addColorStop(0.35, "rgba(251, 207, 232, 0.32)");
      topGlow.addColorStop(1, "rgba(251, 207, 232, 0)");
      ctx.fillStyle = topGlow;
      ctx.beginPath();
      ctx.arc(bonsaiX, topMoonY, 85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFF9F2";
      ctx.beginPath();
      ctx.arc(bonsaiX, topMoonY, 18, 0, Math.PI * 2);
      ctx.fill();

      const sideMoonX = sceneW > width + 80 ? width + (sceneW - width) * 0.62 : sceneW * 0.84;
      const sideMoonY = height * 0.22;
      const sideGlow = ctx.createRadialGradient(sideMoonX, sideMoonY, 12, sideMoonX, sideMoonY, 165);
      sideGlow.addColorStop(0, "rgba(255, 251, 245, 0.96)");
      sideGlow.addColorStop(0.38, "rgba(186, 230, 253, 0.38)");
      sideGlow.addColorStop(0.7, "rgba(244, 114, 182, 0.16)");
      sideGlow.addColorStop(1, "rgba(186, 230, 253, 0)");
      ctx.fillStyle = sideGlow;
      ctx.beginPath();
      ctx.arc(sideMoonX, sideMoonY, 165, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFDF9";
      ctx.beginPath();
      ctx.arc(sideMoonX, sideMoonY, 54, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#191538";
      ctx.beginPath();
      ctx.moveTo(0, waterY);
      ctx.lineTo(0, height * 0.38);
      ctx.quadraticCurveTo(sceneW * 0.25, height * 0.27, sceneW * 0.52, height * 0.39);
      ctx.quadraticCurveTo(sceneW * 0.78, height * 0.28, sceneW, height * 0.37);
      ctx.lineTo(sceneW, waterY);
      ctx.closePath();
      ctx.fill();

      drawPagoda(width * 0.31, waterY - 16, 0.78);
      drawPagoda(width * 0.72, waterY - 14, 0.68);
      if (sceneW > width + 80) {
        drawPagoda(width + (sceneW - width) * 0.34, waterY - 16, 0.82);
      }

      const waterGrad = ctx.createLinearGradient(0, waterY, 0, height);
      waterGrad.addColorStop(0, "#1C1B42");
      waterGrad.addColorStop(0.45, "#131C3B");
      waterGrad.addColorStop(1, "#0B1229");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterY, sceneW, height - waterY);

      for (let r = 0; r < 14; r++) {
        const ry = waterY + 14 + r * 22;
        const rw = (38 - r * 1.8) + Math.sin(t * 2 + r) * 8;
        ctx.fillStyle = `rgba(255, 245, 235, ${0.22 - r * 0.012})`;
        ctx.beginPath();
        ctx.ellipse(sideMoonX, ry, Math.max(8, rw), 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        const bw = (26 - r * 1.2) + Math.cos(t * 2.2 + r) * 6;
        ctx.fillStyle = `rgba(249, 168, 212, ${0.18 - r * 0.01})`;
        ctx.beginPath();
        ctx.ellipse(bonsaiX, ry, Math.max(6, bw), 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "#18292B";
      ctx.beginPath();
      ctx.moveTo(0, waterY - 18);
      ctx.quadraticCurveTo(sceneW * 0.25, waterY + 6, sceneW * 0.5, waterY - 6);
      ctx.quadraticCurveTo(sceneW * 0.78, waterY - 18, sceneW, waterY + 4);
      ctx.lineTo(sceneW, waterY + 16);
      ctx.lineTo(0, waterY + 16);
      ctx.closePath();
      ctx.fill();

      drawBankSakuraTree(width * 0.15, waterY - 6, 0.88, t);
      drawArchedBridge(width * 0.80, waterY - 8, 0.85);
      drawBankSakuraTree(width * 0.88, waterY - 4, 0.82, t);
      if (sceneW > width + 80) {
        drawBankSakuraTree(width + (sceneW - width) * 0.22, waterY - 6, 0.90, t);
        drawBankSakuraTree(width + (sceneW - width) * 0.82, waterY - 4, 0.85, t);
      }
      drawCenterBonsai(bonsaiX, waterY - 8, Math.min(1.05, Math.max(0.75, width / 680)), t);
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
        const rad = 52 * l.scale;
        const aura = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
        aura.addColorStop(0, `rgba(251, 207, 232, ${0.65 * l.glow})`);
        aura.addColorStop(1, "rgba(251, 207, 232, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(lx, ly, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      const s = l.scale * (1 + l.glow * 0.1);
      ctx.save();
      ctx.translate(lx, ly + 4 * s);
      ctx.fillStyle = "rgba(8, 12, 28, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 4, 24 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      const padGrad = ctx.createRadialGradient(-4, -2, 2, 0, 0, 23 * s);
      padGrad.addColorStop(0, "#FBCFE8");
      padGrad.addColorStop(0.65, "#F472B6");
      padGrad.addColorStop(1, "#BE185D");
      ctx.fillStyle = padGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 22 * s, 0.25, Math.PI * 1.92);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 241, 248, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(lx, ly);
      const outerAngles = [-0.85, -0.45, 0, 0.45, 0.85];
      outerAngles.forEach((ang) => {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -8 * s, 4.6 * s, 10.5 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = petalColor;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 250, 253, 0.65)";
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      });

      const innerAngles = [-0.32, 0, 0.32];
      innerAngles.forEach((ang) => {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -7 * s, 3.6 * s, 9 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#FDF2F8";
        ctx.fill();
        ctx.restore();
      });

      ctx.beginPath();
      ctx.arc(0, -4 * s, 3.2 * s, 0, Math.PI * 2);
      ctx.fillStyle = "#FBBF24";
      ctx.fill();
      ctx.restore();

      const el = badgeRefs.current[l.i];
      if (el) {
        const clampedLeft = Math.min(width - 66, Math.max(66, lx));
        el.style.left = `${clampedLeft}px`;
        el.style.top = `${Math.max(76, ly - 22)}px`;
        el.style.transform = "translate(-50%, -100%)";
        el.style.opacity = l.hovered ? "1" : "0.94";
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

      const waterY = height * 0.56;
      petalsRef.current.forEach((pt) => {
        pt.x += (pt.vx + Math.sin(t * 1.5 + pt.y * 0.02) * 14) * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vrot * dt;

        if (pt.y > waterY + ((pt.size * 18) % Math.max(60, height * 0.32))) {
          ripplesRef.current.push({ x: pt.x, y: pt.y, r: 1.5, maxR: 18, alpha: 0.42 });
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
