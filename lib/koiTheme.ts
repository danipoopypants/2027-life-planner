export type KoiColorMode = "default" | "single" | "rainbow" | "rotation" | "individual";

export interface KoiThemeConfig {
  mode: KoiColorMode;
  singleColor: string;
  rotationColors: string[];
  individualColors: string[];
}

export const KOI_LABELS = [
  "Goals",
  "Study Hub",
  "Planner",
  "Habits",
  "Health",
  "My Resources",
  "Journal",
  "Meetings",
];

export const DEFAULT_KOI_ORANGE = "#E85D2A";

export const PRESET_KOI_COLORS = [
  { name: "Classic Koi", hex: "#E85D2A" },
  { name: "Sakura Pink", hex: "#F472B6" },
  { name: "Golden Yamabuki", hex: "#FBBF24" },
  { name: "Aqua Pearl", hex: "#22D3EE" },
  { name: "Emerald Jade", hex: "#34D399" },
  { name: "Lavender", hex: "#A78BFA" },
  { name: "Crimson Kohaku", hex: "#EF4444" },
  { name: "Snow White", hex: "#F8FAFC" },
];

export const DEFAULT_KOI_THEME: KoiThemeConfig = {
  mode: "default",
  singleColor: DEFAULT_KOI_ORANGE,
  rotationColors: ["#E85D2A", "#F472B6", "#FBBF24", "#22D3EE", "#A78BFA"],
  individualColors: ["#E85D2A", "#22D3EE", "#F472B6", "#34D399", "#FBBF24", "#A78BFA", "#FB7185", "#38BDF8"],
};

const STORAGE_KEY = "planner2027_koi_theme";

export function loadKoiTheme(): KoiThemeConfig {
  if (typeof window === "undefined") return DEFAULT_KOI_THEME;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_KOI_THEME;
    const parsed = JSON.parse(raw);
    return {
      mode: parsed.mode || "default",
      singleColor: parsed.singleColor || DEFAULT_KOI_ORANGE,
      rotationColors: Array.isArray(parsed.rotationColors) && parsed.rotationColors.length > 0
        ? parsed.rotationColors
        : DEFAULT_KOI_THEME.rotationColors,
      individualColors: Array.isArray(parsed.individualColors) && parsed.individualColors.length === 7
        ? parsed.individualColors
        : DEFAULT_KOI_THEME.individualColors,
    };
  } catch {
    return DEFAULT_KOI_THEME;
  }
}

export function saveKoiTheme(cfg: KoiThemeConfig) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  window.dispatchEvent(new CustomEvent("koi:theme-updated", { detail: cfg }));
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  if (isNaN(num)) return { r: 232, g: 93, b: 42 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function lerpColor(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

export function resolveKoiColor(cfg: KoiThemeConfig, koiIndex: number, timeSec: number): string {
  if (cfg.mode === "default") return DEFAULT_KOI_ORANGE;
  if (cfg.mode === "single") return cfg.singleColor || DEFAULT_KOI_ORANGE;
  if (cfg.mode === "individual") return cfg.individualColors[koiIndex] || DEFAULT_KOI_ORANGE;
  if (cfg.mode === "rainbow") {
    const hue = Math.round(((koiIndex / 7) * 360 + timeSec * 45) % 360);
    return `hsl(${hue}, 88%, 62%)`;
  }
  const list = cfg.rotationColors.length > 0 ? cfg.rotationColors : [DEFAULT_KOI_ORANGE];
  if (list.length === 1) return list[0];
  const cyclePos = (timeSec / 3.5 + koiIndex * 0.25) % list.length;
  const idxA = Math.floor(cyclePos) % list.length;
  const idxB = (idxA + 1) % list.length;
  const blend = cyclePos - Math.floor(cyclePos);
  return lerpColor(list[idxA], list[idxB], blend);
}
