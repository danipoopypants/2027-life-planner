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

const GARDEN_PALETTE = [
  "#F4A261", // Marigold
  "#F7A8B8", // Peony Pink
  "#E9C46A", // Buttercup Gold
  "#98D8C8", // Mint Blossom
  "#F28482", // Wild Rose
  "#CDB4DB", // Lavender Crocus
  "#FFF3B0", // Daisy Cream
  "#A0C4FF", // Sky Bluebell
];

const MEADOW_SPOTS = [
  { rx: 0.24, ry: 0.34 },
  { rx: 0.74, ry: 0.32 },
  { rx: 0.22, ry: 0.54 },
  { rx: 0.50, ry: 0.58 },
  { rx: 0.78, ry: 0.53 },
  { rx: 0.30, ry: 0.74 },
  { rx: 0.68, ry: 0.73 },
  { rx: 0.50, ry: 0.76 },
];

type Blossom = {
  i: number;
  route: (typeof ROUTES)[number];
  rx: number;
  ry: number;
  phase: number;
  scale: number;
  glow: number;
  hovered: boolean;
  petals: number;
  stemH: number;
};

type Pollen = { x: number; y: number; vy: number; r: number; alpha: number };

export default function GardenMeadowCanvas() {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const badgeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const themeRef = useRef<KoiThemeConfig>(DEFAULT_KOI_THEME);
  const hoveredRef = useRef<number | null>(null);
  const moveModeRef = useRef<boolean>(false);
  const draggingIdxRef = useRef<number | null>(null);
  const moveHoverIdxRef = useRef<number | null>(null);
  const draggedMovedRef = useRef<boolean>(false);
  const selectedRef = useRef<number | null>(null);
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

    let savedSpots = MEADOW_SPOTS;
    try {
      const raw = window.localStorage.getItem("planner2027_garden_spots");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === ROUTES.length) savedSpots = parsed;
      }
    } catch {}

    blossomsRef.current = ROUTES.map((route, i) => ({
      i,
      route,
      rx: savedSpots[i]?.rx ?? MEADOW_SPOTS[i].rx,
      ry: savedSpots[i]?.ry ?? MEADOW_SPOTS[i].ry,
      phase: i * 1.15,
      scale: 0.95 + (i % 3) * 0.1,
      glow: 0,
      hovered: false,
      petals: 5 + (i % 4),
      stemH: 26 + (i % 3) * 5,
    }));

    const onMoveToggle = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      moveModeRef.current = Boolean(custom.detail);
    };
    const onMoveReset = () => {
      blossomsRef.current.forEach((b, idx) => {
        b.rx = MEADOW_SPOTS[idx].rx;
        b.ry = MEADOW_SPOTS[idx].ry;
      });
      window.localStorage.removeItem("planner2027_garden_spots");
    };
    const onContainerPointerDown = (e: PointerEvent) => {
      if (!moveModeRef.current) return;
      const rect = container.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const padX = Math.min(72, rect.width * 0.18);
      let closestIdx: number | null = null;
      let closestDist = 46;
      blossomsRef.current.forEach((b, idx) => {
        const rx = Math.min(rect.width - padX, Math.max(padX, rect.width * b.rx));
        const ry = Math.min(rect.height - 125, Math.max(115, rect.height * b.ry)) - b.stemH * 0.5;
        const d = Math.hypot(px - rx, py - ry);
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
        let bestDist = 46;
        blossomsRef.current.forEach((b, idx) => {
          const rx = Math.min(rect.width - padX, Math.max(padX, rect.width * b.rx));
          const ry = Math.min(rect.height - 125, Math.max(115, rect.height * b.ry)) - b.stemH * 0.5;
          const d = Math.hypot(px - rx, py - ry);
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
      const idx = draggingIdxRef.current;
      const b = blossomsRef.current[idx];
      if (!b) return;
      b.rx = Math.min(0.88, Math.max(0.12, (e.clientX - rect.left) / rect.width));
      b.ry = Math.min(0.86, Math.max(0.18, (e.clientY - rect.top + 28) / rect.height));
    };
    const onPointerUp = () => {
      if (draggingIdxRef.current !== null) {
        draggingIdxRef.current = null;
        const spots = blossomsRef.current.map((b) => ({ rx: b.rx, ry: b.ry }));
        window.localStorage.setItem("planner2027_garden_spots", JSON.stringify(spots));
      }
    };
    window.addEventListener("garden:move-mode", onMoveToggle);
    window.addEventListener("garden:reset-spots", onMoveReset);
    container.addEventListener("pointerdown", onContainerPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    pollenRef.current = Array.from({ length: 24 }, () => ({
      x: Math.random() * Math.max(400, width),
      y: Math.random() * Math.max(600, height),
      vy: -6 - Math.random() * 10,
      r: 1.5 + Math.random() * 2,
      alpha: 0.25 + Math.random() * 0.4,
    }));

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
      ctx.fillStyle = "#FAF6EC";
      ctx.fillRect(-52, -32, 74, 46);
      ctx.fillRect(22, -20, 42, 34);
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
      ctx.fillStyle = "#2E3B32";
      ctx.fillRect(-38, -20, 14, 14);
      ctx.fillRect(-4, -20, 14, 14);
      ctx.fillRect(34, -10, 12, 12);
      ctx.fillStyle = "#E9C46A";
      ctx.fillRect(-20, -6, 11, 20);
      ctx.restore();
    }

    function drawGreenhouse(gx: number, gy: number, s: number) {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.scale(s, s);
      ctx.fillStyle = "rgba(235, 250, 245, 0.55)";
      ctx.strokeStyle = "#2E4636";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-40, 12);
      ctx.lineTo(-40, -24);
      ctx.lineTo(0, -48);
      ctx.lineTo(40, -24);
      ctx.lineTo(40, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(0, 12);
      ctx.moveTo(-20, -36);
      ctx.lineTo(-20, 12);
      ctx.moveTo(20, -36);
      ctx.lineTo(20, 12);
      ctx.moveTo(-40, -10);
      ctx.lineTo(40, -10);
      ctx.stroke();
      ctx.fillStyle = "#5B8E55";
      ctx.beginPath();
      ctx.arc(-18, 4, 8, 0, Math.PI * 2);
      ctx.arc(16, 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    type VegType = "cabbages" | "carrots" | "tomatoes" | "beetroot" | "cucumbers" | "pumpkins";

    function drawGardenSign(sx: number, sy: number, type: VegType) {
      ctx.save();
      ctx.translate(sx, sy);
      // Wooden post
      ctx.fillStyle = "#5C3D28";
      ctx.fillRect(-1.5, -5, 3, 18);
      // Cream wooden sign plaque
      ctx.fillStyle = "#FDF8E8";
      ctx.strokeStyle = "#5C3D28";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-13, -24, 26, 20, 4);
      ctx.fill();
      ctx.stroke();

      // Illustrated full-grown vegetable icon on the sign
      ctx.save();
      ctx.translate(0, -14);
      if (type === "carrots") {
        ctx.strokeStyle = "#3D7A40";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(2, -3);
        ctx.lineTo(6, -7);
        ctx.moveTo(2, -3);
        ctx.lineTo(7, -3);
        ctx.stroke();
        ctx.fillStyle = "#F47C2C";
        ctx.beginPath();
        ctx.moveTo(3, -4);
        ctx.lineTo(0, -1);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill();
      } else if (type === "cabbages") {
        ctx.fillStyle = "#7BA852";
        ctx.beginPath();
        ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#F7F5E6";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0.2, 2.8);
        ctx.stroke();
      } else if (type === "tomatoes") {
        ctx.fillStyle = "#E63946";
        ctx.beginPath();
        ctx.arc(0, 1, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#2E6F40";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-3, -4);
        ctx.lineTo(0, -2);
        ctx.lineTo(3, -4);
        ctx.moveTo(0, -2);
        ctx.lineTo(0, -6);
        ctx.stroke();
      } else if (type === "beetroot") {
        ctx.strokeStyle = "#4A8B4C";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.lineTo(-3, -7);
        ctx.moveTo(0, -3);
        ctx.lineTo(3, -7);
        ctx.stroke();
        ctx.fillStyle = "#8E2456";
        ctx.beginPath();
        ctx.arc(0, 1, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-1.5, 5);
        ctx.lineTo(0, 8);
        ctx.lineTo(1.5, 5);
        ctx.fill();
      } else if (type === "cucumbers") {
        ctx.save();
        ctx.rotate(-0.45);
        ctx.fillStyle = "#3E8849";
        ctx.beginPath();
        ctx.roundRect(-7, -2.6, 14, 5.2, 2.6);
        ctx.fill();
        ctx.fillStyle = "#A3D977";
        ctx.fillRect(-3, -1, 1.5, 1.5);
        ctx.fillRect(2, 0.5, 1.5, 1.5);
        ctx.restore();
      } else {
        ctx.fillStyle = "#E76F51";
        ctx.beginPath();
        ctx.ellipse(0, 1, 6.2, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#B84A2E";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 1, 2.6, 4.8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#4A7C44";
        ctx.fillRect(-1, -5.5, 2, 2.5);
      }
      ctx.restore();
      ctx.restore();
    }

    function drawVegPatch(
      bx: number,
      by: number,
      type: VegType,
      _label: string,
      count: number,
      s: number
    ) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(s, s);
      const bedW = count * 26 + 14;
      ctx.fillStyle = "#7D5430";
      ctx.beginPath();
      ctx.roundRect(-bedW * 0.5, -8, bedW, 16, 8);
      ctx.fill();
      ctx.strokeStyle = "#5B3B1E";
      ctx.lineWidth = 1;
      ctx.stroke();

      for (let i = 0; i < count; i++) {
        const cx = -bedW * 0.5 + 20 + i * 26;
        if (type === "cabbages") {
          ctx.fillStyle = "#8EB15C";
          ctx.beginPath();
          ctx.arc(cx, -2, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#F7F5E6";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, -2, 5, 0.3, 2.7);
          ctx.stroke();
        } else if (type === "carrots") {
          // Carrots grow underground: only feathery leafy green tops sprout above the soil
          ctx.strokeStyle = "#4B9449";
          ctx.lineWidth = 1.8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cx, -1);
          ctx.quadraticCurveTo(cx - 5, -8, cx - 7, -12);
          ctx.moveTo(cx, -1);
          ctx.lineTo(cx, -14);
          ctx.moveTo(cx, -1);
          ctx.quadraticCurveTo(cx + 5, -8, cx + 7, -12);
          ctx.stroke();
        } else if (type === "beetroot") {
          // Beetroot grows underground: lush red-veined green leaves above the soil
          ctx.fillStyle = "#4D8B4E";
          ctx.beginPath();
          ctx.ellipse(cx - 3.5, -8, 3.2, 5.5, -0.35, 0, Math.PI * 2);
          ctx.ellipse(cx + 3.5, -8, 3.2, 5.5, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#A8325E";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx, -2);
          ctx.lineTo(cx - 4, -10);
          ctx.moveTo(cx, -2);
          ctx.lineTo(cx + 4, -10);
          ctx.stroke();
        } else if (type === "tomatoes") {
          // Upright staked tomato plant with red cherry tomatoes
          ctx.strokeStyle = "#5C3D28";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx, 2);
          ctx.lineTo(cx, -18);
          ctx.stroke();
          ctx.fillStyle = "#568E52";
          ctx.beginPath();
          ctx.arc(cx - 3, -9, 4.5, 0, Math.PI * 2);
          ctx.arc(cx + 3, -13, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#E63946";
          ctx.beginPath();
          ctx.arc(cx - 3.5, -8, 2.5, 0, Math.PI * 2);
          ctx.arc(cx + 3.5, -12, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (type === "cucumbers") {
          // Cucumber trellis plant with climbing vine & hanging green cucumbers
          ctx.strokeStyle = "#6B4B32";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx - 4, 2);
          ctx.lineTo(cx - 4, -18);
          ctx.moveTo(cx + 4, 2);
          ctx.lineTo(cx + 4, -18);
          ctx.moveTo(cx - 5, -13);
          ctx.lineTo(cx + 5, -13);
          ctx.stroke();
          ctx.fillStyle = "#5B9A53";
          ctx.beginPath();
          ctx.arc(cx, -13, 5.5, 0, Math.PI * 2);
          ctx.arc(cx - 2, -7, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#2D6A3E";
          ctx.beginPath();
          ctx.roundRect(cx + 1.5, -10, 3.2, 8.5, 1.6);
          ctx.fill();
        } else {
          ctx.fillStyle = "#E76F51";
          ctx.beginPath();
          ctx.ellipse(cx, -2, 7.5, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#B84A2E";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, -2, 3.2, 6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      drawGardenSign(bedW * 0.5 + 18, 0, type);
      ctx.restore();
    }

    function drawFarmhouse(fx: number, fy: number, s: number) {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(s, s);
      // Traditional barn-red main farmhouse + side wing + silo
      ctx.fillStyle = "#B83B2B";
      ctx.fillRect(-62, -38, 78, 52);
      ctx.fillRect(16, -26, 46, 40);
      // White corner & roofline trim
      ctx.fillStyle = "#FDF8EC";
      ctx.fillRect(-62, -38, 3.5, 52);
      ctx.fillRect(12.5, -38, 3.5, 52);
      ctx.fillRect(58.5, -26, 3.5, 40);
      // Silo
      ctx.fillStyle = "#EAE3D2";
      ctx.fillRect(62, -40, 18, 54);
      ctx.fillStyle = "#9E3224";
      ctx.beginPath();
      ctx.arc(71, -40, 9, Math.PI, 0);
      ctx.fill();
      // Classic gambrel / pitched barn roofs with white eaves
      ctx.fillStyle = "#4A2E22";
      ctx.beginPath();
      ctx.moveTo(-69, -38);
      ctx.lineTo(-54, -56);
      ctx.lineTo(-23, -68);
      ctx.lineTo(8, -56);
      ctx.lineTo(23, -38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#FDF8EC";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(14, -26);
      ctx.lineTo(39, -46);
      ctx.lineTo(65, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Chimney & smoke puff
      ctx.fillStyle = "#7D4E3D";
      ctx.fillRect(-46, -64, 9, 18);
      ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
      ctx.beginPath();
      ctx.arc(-41, -72, 5, 0, Math.PI * 2);
      ctx.arc(-36, -79, 6.5, 0, Math.PI * 2);
      ctx.fill();

      // White-framed windows & hayloft window
      ctx.fillStyle = "#FDF8EC";
      ctx.fillRect(-30, -53, 14, 11);
      ctx.fillRect(-50, -24, 15, 14);
      ctx.fillRect(-11, -24, 15, 14);
      ctx.fillStyle = "#2C3E32";
      ctx.fillRect(-28, -51, 10, 7);
      ctx.fillRect(-48, -22, 11, 10);
      ctx.fillRect(-9, -22, 11, 10);

      // Classic white X-braced barn doors
      ctx.fillStyle = "#FDF8EC";
      ctx.fillRect(-33, -8, 20, 22);
      ctx.fillRect(28, -10, 22, 24);
      ctx.strokeStyle = "#B83B2B";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-33, -8);
      ctx.lineTo(-13, 14);
      ctx.moveTo(-13, -8);
      ctx.lineTo(-33, 14);
      ctx.moveTo(28, -10);
      ctx.lineTo(50, 14);
      ctx.moveTo(50, -10);
      ctx.lineTo(28, 14);
      ctx.stroke();
      ctx.restore();
    }

    function drawLittleHen(hx: number, hy: number) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.fillStyle = "#FFFDF7";
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-5, -5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#E76F51";
      ctx.beginPath();
      ctx.arc(-5, -8.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F4A261";
      ctx.beginPath();
      ctx.moveTo(-8, -5);
      ctx.lineTo(-11, -4);
      ctx.lineTo(-8, -3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawFruitTree(tx: number, ty: number, r: number) {
      drawFolkTree(tx, ty, r, "#689659", "trunk");
      ctx.save();
      ctx.fillStyle = "#F4A261";
      const fruits = [[-0.45, -0.35], [0.35, -0.42], [-0.15, -0.58], [0.48, -0.05], [-0.42, 0.08], [0.12, 0.15]];
      fruits.forEach(([fx, fy]) => {
        ctx.beginPath();
        ctx.arc(tx + fx * r, ty - r * 0.15 + fy * r, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    function drawMeadowBackdrop() {
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.35);
      sky.addColorStop(0, "#B8DCE5");
      sky.addColorStop(1, "#DCEEF2");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, sceneW, height);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
      ctx.lineWidth = 6;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(sceneW * (0.06 + i * 0.12), 18 + (i % 3) * 14);
        ctx.lineTo(sceneW * (0.18 + i * 0.12), 6 + (i % 2) * 12);
        ctx.stroke();
      }

      // Horizon tree line planted directly on the top hill crest across full sceneW
      const getTopHillY = (rx: number) => {
        if (rx <= 0.65) {
          const t = rx / 0.65;
          return (1 - t) * (1 - t) * (height * 0.21) + 2 * (1 - t) * t * (height * 0.12) + t * t * (height * 0.23);
        }
        const t = (rx - 0.65) / 0.35;
        return (1 - t) * (1 - t) * (height * 0.23) + 2 * (1 - t) * t * (height * 0.28) + t * t * (height * 0.19);
      };
      const horizonTrees = [0.05, 0.12, 0.28, 0.36, 0.52, 0.61, 0.74, 0.84, 0.93];
      horizonTrees.forEach((rx, idx) => {
        const r = 17 + (idx % 2) * 4;
        const hillY = getTopHillY(rx);
        drawFolkTree(sceneW * rx, hillY - r * 0.65, r, idx % 2 === 0 ? "#7BA05B" : "#568259", "trunk");
      });

      // Rolling folk-art hills spanning full viewport width
      ctx.fillStyle = "#A3B86C";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.21);
      ctx.quadraticCurveTo(sceneW * 0.3, height * 0.12, sceneW * 0.65, height * 0.23);
      ctx.quadraticCurveTo(sceneW * 0.85, height * 0.28, sceneW, height * 0.19);
      ctx.lineTo(sceneW, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#E4BE58";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.33);
      ctx.quadraticCurveTo(sceneW * 0.45, height * 0.22, sceneW, height * 0.35);
      ctx.lineTo(sceneW, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Define green meadow path & clip grass hatch-strokes strictly inside the green meadow
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, height * 0.43);
      ctx.quadraticCurveTo(sceneW * 0.28, height * 0.51, sceneW * 0.62, height * 0.41);
      ctx.quadraticCurveTo(sceneW * 0.85, height * 0.35, sceneW, height * 0.45);
      ctx.lineTo(sceneW, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = "#7BA168";
      ctx.fill();
      ctx.clip();

      // Foreground darker green meadow hill
      ctx.fillStyle = "#54825A";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.66);
      ctx.quadraticCurveTo(sceneW * 0.5, height * 0.56, sceneW, height * 0.68);
      ctx.lineTo(sceneW, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Grass hatch-strokes strictly inside green meadow hills
      ctx.strokeStyle = "rgba(34, 62, 38, 0.24)";
      ctx.lineWidth = 1.4;
      for (let gx = 16; gx < sceneW - 10; gx += 26) {
        for (let gy = Math.floor(height * 0.37); gy < height - 16; gy += 28) {
          const offset = ((gx + gy) % 13) - 6;
          ctx.beginPath();
          ctx.moveTo(gx + offset, gy);
          ctx.lineTo(gx + offset + 2, gy - 7);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Cottages, greenhouse, cabbage patch, hen & folk-art trees
      drawCottage(width * 0.22, height * 0.21, 0.52);
      drawGreenhouse(width * 0.84, height * 0.26, 0.72);
      drawCottage(width * 0.50, height * 0.43, 0.88);
      drawLittleHen(width * 0.36, height * 0.56);
      drawVegPatch(width * 0.19, height * 0.65, "cabbages", "Cabbages", 3, 0.85);
      drawVegPatch(width * 0.21, height * 0.71, "carrots", "Carrots", 3, 0.85);

      drawFarmhouse(width * 0.47, height * 0.84, 0.84);
      drawVegPatch(width * 0.23, height * 0.87, "tomatoes", "Tomatoes", 3, 0.86);
      drawVegPatch(width * 0.25, height * 0.93, "beetroot", "Beetroot", 3, 0.86);
      drawVegPatch(width * 0.71, height * 0.85, "cucumbers", "Cucumbers", 3, 0.86);
      drawVegPatch(width * 0.73, height * 0.91, "pumpkins", "Pumpkins", 3, 0.86);

      drawFolkTree(width * 0.10, height * 0.48, 30, "#5E8B63", "vein");
      drawFolkTree(width * 0.20, height * 0.46, 25, "#2A6F68", "dots");
      drawFruitTree(width * 0.68, height * 0.47, 27);
      drawFolkTree(width * 0.88, height * 0.45, 26, "#2A6F68", "dots");
      drawFolkTree(width * 0.90, height * 0.74, 32, "#2A6F68", "dots");
      drawFruitTree(width * 0.78, height * 0.76, 28);
      drawFolkTree(width * 0.10, height * 0.80, 30, "#8EB15C", "vein");

      if (sceneW > width + 80) {
        const rw = sceneW - width;
        drawCottage(width + rw * 0.28, height * 0.23, 0.56);
        drawCottage(width + rw * 0.74, height * 0.25, 0.50);
        drawCottage(width + rw * 0.52, height * 0.46, 0.84);
        drawGreenhouse(width + rw * 0.84, height * 0.48, 0.68);
        drawLittleHen(width + rw * 0.38, height * 0.55);
        drawVegPatch(width + rw * 0.48, height * 0.76, "carrots", "Carrots", 3, 0.86);
        drawVegPatch(width + rw * 0.50, height * 0.83, "tomatoes", "Tomatoes", 3, 0.86);
        drawFolkTree(width + rw * 0.18, height * 0.52, 31, "#5E8B63", "vein");
        drawFruitTree(width + rw * 0.68, height * 0.50, 28);
        drawFolkTree(width + rw * 0.24, height * 0.80, 34, "#2A6F68", "dots");
        drawFolkTree(width + rw * 0.82, height * 0.81, 31, "#8EB15C", "vein");
      }
    }
    function resolveFlowerColor(idx: number, t: number): string {
      const cfg = themeRef.current;
      if (cfg.mode === "default") return GARDEN_PALETTE[idx % GARDEN_PALETTE.length];
      return resolveKoiColor(cfg, idx, t);
    }

    function drawRootedBlossom(b: Blossom, t: number, dt: number) {
      const petalColor = resolveFlowerColor(b.i, t);
      const dotEl = dotRefs.current[b.i];
      if (dotEl) {
        dotEl.style.backgroundColor = petalColor;
        dotEl.style.boxShadow = `0 0 8px ${petalColor}`;
      }

      b.glow += ((b.hovered ? 1 : 0) - b.glow) * Math.min(1, dt * 7);

      const padX = Math.min(72, width * 0.18);
      const rootX = Math.min(width - padX, Math.max(padX, width * b.rx));
      const rootY = Math.min(height - 125, Math.max(115, height * b.ry));

      const breezeAngle = Math.sin(t * 1.85 + b.phase) * 0.24 + Math.sin(t * 3.1 + b.phase * 0.7) * 0.06;
      const swayX = Math.sin(breezeAngle) * b.stemH;
      const swayY = Math.cos(breezeAngle) * b.stemH;
      const headX = rootX + swayX;
      const headY = rootY - swayY;

      ctx.save();
      ctx.strokeStyle = "#2E5436";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      ctx.quadraticCurveTo(rootX + swayX * 0.35, rootY - swayY * 0.55, headX, headY);
      ctx.stroke();

      const leafX = rootX + swayX * 0.45;
      const leafY = rootY - swayY * 0.45;
      ctx.save();
      ctx.translate(leafX, leafY);
      ctx.rotate(breezeAngle + (b.i % 2 === 0 ? 0.55 : -0.55));
      ctx.beginPath();
      ctx.ellipse(b.i % 2 === 0 ? 7 : -7, 0, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#5B8E55";
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "#284B30";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rootX - 5, rootY + 1);
      ctx.lineTo(rootX - 8, rootY - 5);
      ctx.moveTo(rootX + 5, rootY + 1);
      ctx.lineTo(rootX + 8, rootY - 5);
      ctx.stroke();
      ctx.restore();

      if (b.glow > 0.02) {
        const rad = 48 * b.scale;
        const aura = ctx.createRadialGradient(headX, headY, 4, headX, headY, rad);
        aura.addColorStop(0, `rgba(255, 246, 200, ${0.7 * b.glow})`);
        aura.addColorStop(1, "rgba(255, 246, 200, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(headX, headY, rad, 0, Math.PI * 2);
        ctx.fill();
      }



      const bloomScale = b.scale * (1 + b.glow * 0.14);
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(breezeAngle * 1.15);
      const rPetal = 13.5 * bloomScale;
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

      ctx.beginPath();
      ctx.arc(0, 0, 5.2 * bloomScale, 0, Math.PI * 2);
      ctx.fillStyle = "#F4A261";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 2.5 * bloomScale, 0, Math.PI * 2);
      ctx.fillStyle = "#FFF8E7";
      ctx.fill();
      ctx.restore();

      const el = badgeRefs.current[b.i];
      if (el) {
        const clampedLeft = Math.min(width - 66, Math.max(66, headX));
        el.style.left = `${clampedLeft}px`;
        el.style.top = `${Math.max(76, headY - 24)}px`;
        el.style.transform = "translate(-50%, -100%)";
        el.style.opacity = b.hovered ? "1" : "0.94";
        el.style.display = "block";
      }
    }

    function loop(now = 0) {
      if (!lastFrameRef.current) lastFrameRef.current = now;
      const dt = Math.min(0.05, (now - lastFrameRef.current) * 0.001);
      lastFrameRef.current = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, sceneW, height);
      drawMeadowBackdrop();

      pollenRef.current.forEach((pt) => {
        pt.y += pt.vy * dt;
        pt.x += Math.sin(t * 1.4 + pt.y * 0.02) * 12 * dt;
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
        b.hovered = hoveredRef.current === b.i || selectedRef.current === b.i || (moveModeRef.current && (moveHoverIdxRef.current === b.i || draggingIdxRef.current === b.i));
        drawRootedBlossom(b, t, dt);
      });

      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("garden:move-mode", onMoveToggle);
      window.removeEventListener("garden:reset-spots", onMoveReset);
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
              className={`absolute z-20 inline-flex items-center gap-1.5 rounded-full border border-amber-50/50 bg-[#263C2B]/80 backdrop-blur-xl px-3.5 py-1.5 text-xs font-medium text-amber-50 shadow-[0_6px_20px_rgba(20,38,24,0.35)] transition-colors duration-300 cursor-pointer select-none hover:border-white hover:bg-[#263C2B]/95 ${active ? "ring-1 ring-white/80" : ""}`}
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
