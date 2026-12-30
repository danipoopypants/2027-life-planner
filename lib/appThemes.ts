export type AppThemeId = "koi-pond" | "garden" | "sakura" | "hk-lantern" | string;

export interface AppThemeDefinition {
  id: AppThemeId;
  name: string;
  tagline: string;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
  videoSrc?: string;
  bgGradient: string;
}

export const APP_THEMES: AppThemeDefinition[] = [
  {
    id: "koi-pond",
    name: "Koi Pond (Default)",
    tagline: "Frosty white-blue glass, emerald pond & swimming koi",
    swatchPrimary: "#0F4C58",
    swatchSecondary: "#BAE6FD",
    swatchAccent: "#183830",
    videoSrc: "/moodboard/koi-pond-loop.mp4",
    bgGradient: "linear-gradient(135deg, #09323B 0%, #0F4C58 50%, #0A3A44 100%)",
  },
  {
    id: "garden",
    name: "Garden Meadow",
    tagline: "Storybook cottage hills, sage trees & swaying blossoms",
    swatchPrimary: "#587D52",
    swatchSecondary: "#E9C46A",
    swatchAccent: "#233827",
    bgGradient: "linear-gradient(180deg, #C7E3EA 0%, #8BB174 45%, #3E6648 100%)",
  },
  {
    id: "sakura",
    name: "Sakura Twilight",
    tagline: "Moonlit sakura bonsai, temples, bridge & floating lotuses",
    swatchPrimary: "#1E1636",
    swatchSecondary: "#F9A8D4",
    swatchAccent: "#3B1D4A",
    bgGradient: "linear-gradient(180deg, #0F1029 0%, #261C47 50%, #141A33 100%)",
  },
  {
    id: "hk-lantern",
    name: "Hong Kong Lantern District",
    tagline: "Neon tong lau streets, harbour skyline & day-to-night glowing lanterns",
    swatchPrimary: "#7F1D1D",
    swatchSecondary: "#FBBF24",
    swatchAccent: "#1E1B4B",
    bgGradient: "linear-gradient(180deg, #1E1B4B 0%, #7F1D1D 55%, #111827 100%)",
  },
];

const THEME_STORAGE_KEY = "planner2027_active_theme";

export function loadActiveTheme(): AppThemeId {
  if (typeof window === "undefined") return "koi-pond";
  return window.localStorage.getItem(THEME_STORAGE_KEY) || "koi-pond";
}

export function saveActiveTheme(themeId: AppThemeId) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
  document.documentElement.setAttribute("data-theme", themeId);
  window.dispatchEvent(new CustomEvent("app:theme-updated", { detail: themeId }));
}
