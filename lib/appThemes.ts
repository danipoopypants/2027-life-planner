export type AppThemeId = "koi-pond" | string;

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
