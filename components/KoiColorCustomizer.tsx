"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ThemeSwitcher from "./ThemeSwitcher";
import { Fish, Flower2, Move, Palette, Plus, RotateCcw, Settings, Sparkles, X } from "lucide-react";
import { AppThemeId, loadActiveTheme } from "@/lib/appThemes";
import {
  DEFAULT_KOI_ORANGE,
  DEFAULT_KOI_THEME,
  KOI_LABELS,
  KoiColorMode,
  KoiThemeConfig,
  PRESET_KOI_COLORS,
  loadKoiTheme,
  saveKoiTheme,
} from "@/lib/koiTheme";

export default function KoiColorCustomizer() {
  const [open, setOpen] = useState(false);
  const [cfg, setCfg] = useState<KoiThemeConfig>(DEFAULT_KOI_THEME);
  const [rotPick, setRotPick] = useState("#F472B6");
  const [activeTheme, setActiveTheme] = useState<AppThemeId>("koi-pond");
  const [moveFlowers, setMoveFlowers] = useState(false);

  useEffect(() => {
    setCfg(loadKoiTheme());
    setActiveTheme(loadActiveTheme());
    const onTheme = (e: Event) => {
      const custom = e as CustomEvent<AppThemeId>;
      if (custom.detail) setActiveTheme(custom.detail);
    };
    window.addEventListener("app:theme-updated", onTheme);
    return () => window.removeEventListener("app:theme-updated", onTheme);
  }, []);

  function updateConfig(next: KoiThemeConfig) {
    setCfg(next);
    saveKoiTheme(next);
  }

  function setMode(mode: KoiColorMode) {
    updateConfig({ ...cfg, mode });
  }

  function toggleRotationColor(hex: string) {
    const exists = cfg.rotationColors.includes(hex);
    if (exists && cfg.rotationColors.length <= 1) return;
    const nextList = exists
      ? cfg.rotationColors.filter((c) => c !== hex)
      : [...cfg.rotationColors, hex];
    updateConfig({ ...cfg, mode: "rotation", rotationColors: nextList });
  }

  function setIndividualFishColor(idx: number, hex: string) {
    const copy = [...cfg.individualColors];
    copy[idx] = hex;
    updateConfig({ ...cfg, mode: "individual", individualColors: copy });
  }

  return (
    <div className="fixed bottom-4 left-16 right-4 md:right-auto z-30 flex flex-col items-start">
      {open && (
        <div className="mb-3 w-full max-w-[340px] sm:w-[360px] rounded-3xl bg-[#07262C]/90 backdrop-blur-2xl border border-cyan-100/30 p-4 shadow-2xl text-white space-y-3.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Fish className="w-4 h-4 text-amber-200" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-50">{activeTheme === "garden" ? "Flower Colours" : activeTheme === "sakura" ? "Lotus Colours" : activeTheme === "hk-lantern" ? "Lantern Colours" : "Koi Fish Colours"}</h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateConfig(DEFAULT_KOI_THEME)}
                title="Reset to classic koi orange"
                className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-cyan-200/80 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-cyan-200/80 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "default", label: "Default" },
                { id: "single", label: "Custom / Preset" },
                { id: "rainbow", label: "Rainbow" },
                { id: "rotation", label: "Rotation" },
                { id: "individual", label: activeTheme === "garden" ? "Each Flower" : activeTheme === "sakura" ? "Each Lotus" : activeTheme === "hk-lantern" ? "Each Lantern" : "Each Fish" },
              ] as { id: KoiColorMode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                  cfg.mode === tab.id
                    ? "bg-white text-[#183830] font-semibold shadow"
                    : "bg-white/10 text-cyan-100/80 hover:bg-white/20"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {cfg.mode === "default" && (
            <div className="flex items-center justify-between rounded-2xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-xs">
              <span className="text-cyan-100/85">Classic Kohaku Koi Orange</span>
              <span className="w-5 h-5 rounded-full border border-white/30" style={{ backgroundColor: DEFAULT_KOI_ORANGE }} />
            </div>
          )}

          {cfg.mode === "single" && (
            <div className="flex flex-wrap gap-2 items-center">
              {PRESET_KOI_COLORS.map((p) => (
                <button
                  key={p.hex}
                  type="button"
                  title={p.name}
                  onClick={() => updateConfig({ ...cfg, mode: "single", singleColor: p.hex })}
                  style={{ backgroundColor: p.hex }}
                  className={`w-6 h-6 rounded-full border border-white/30 transition cursor-pointer ${
                    cfg.singleColor.toLowerCase() === p.hex.toLowerCase() ? "ring-2 ring-white scale-110" : "opacity-85 hover:opacity-100"
                  }`}
                />
              ))}
              <label
                title="Pick any custom color"
                className="w-6 h-6 rounded-full bg-white/15 border border-white/30 flex items-center justify-center cursor-pointer hover:bg-white/25"
              >
                <Palette className="w-3.5 h-3.5 text-white" />
                <input
                  type="color"
                  value={cfg.singleColor}
                  onChange={(e) => updateConfig({ ...cfg, mode: "single", singleColor: e.target.value })}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {cfg.mode === "rainbow" && (
            <div className="rounded-2xl bg-gradient-to-r from-rose-400/20 via-amber-300/20 to-cyan-400/20 border border-white/15 px-3.5 py-2.5 text-xs text-amber-50 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-200 shrink-0" />
              <span>All 7 koi shimmer smoothly across a full spectrum rainbow!</span>
            </div>
          )}

          {cfg.mode === "rotation" && (
            <div className="space-y-2.5">
              <p className="text-[11px] text-cyan-200/75">Select 2+ colours to cycle through every few seconds:</p>
              <div className="flex flex-wrap gap-2 items-center">
                {PRESET_KOI_COLORS.map((p) => {
                  const active = cfg.rotationColors.includes(p.hex);
                  return (
                    <button
                      key={p.hex}
                      type="button"
                      title={p.name}
                      onClick={() => toggleRotationColor(p.hex)}
                      style={{ backgroundColor: p.hex }}
                      className={`w-6 h-6 rounded-full border transition cursor-pointer ${
                        active ? "ring-2 ring-white border-white scale-110" : "border-white/25 opacity-45 hover:opacity-85"
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="color"
                  value={rotPick}
                  onChange={(e) => setRotPick(e.target.value)}
                  className="w-7 h-7 rounded-lg bg-transparent border border-white/20 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!cfg.rotationColors.includes(rotPick)) {
                      updateConfig({ ...cfg, mode: "rotation", rotationColors: [...cfg.rotationColors, rotPick] });
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[#183830] text-[11px] font-semibold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Custom to Rotation
                </button>
              </div>
            </div>
          )}

          {cfg.mode === "individual" && (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {KOI_LABELS.map((label, idx) => (
                <div key={label} className="flex items-center justify-between rounded-xl bg-white/5 border border-white/10 px-3 py-1.5">
                  <span className="text-xs text-amber-50">{label}</span>
                  <div className="flex items-center gap-1.5">
                    {["#E85D2A", "#22D3EE", "#F472B6", "#34D399", "#FBBF24", "#A78BFA"].map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        onClick={() => setIndividualFishColor(idx, sw)}
                        style={{ backgroundColor: sw }}
                        className={`w-4 h-4 rounded-full cursor-pointer ${
                          cfg.individualColors[idx]?.toLowerCase() === sw.toLowerCase() ? "ring-2 ring-white scale-110" : "opacity-75"
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={cfg.individualColors[idx] || DEFAULT_KOI_ORANGE}
                      onChange={(e) => setIndividualFishColor(idx, e.target.value)}
                      title={`Custom color for ${label}`}
                      className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <ThemeSwitcher />

        <Link
          href="/settings"
          title="Account & Settings"
          className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white hover:bg-sky-50 text-[#183830] text-xs font-semibold shadow-xl border border-white transition cursor-pointer"
        >
          <Settings className="w-4 h-4 text-[#183830]" />
          <span>Settings</span>
        </Link>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-sky-50 text-[#183830] text-xs font-semibold shadow-xl border border-white transition cursor-pointer"
        >
          {(activeTheme === "garden" || activeTheme === "sakura") ? <Flower2 className="w-4 h-4 text-[#183830]" /> : <Fish className="w-4 h-4 text-[#183830]" />}
          <span>{activeTheme === "garden" ? "Change Flower Colour" : activeTheme === "sakura" ? "Change Lotus Colour" : activeTheme === "hk-lantern" ? "Change Lantern Colour" : "Change Fish Colour"}</span>
        </button>

        {(activeTheme === "garden" || activeTheme === "sakura" || activeTheme === "hk-lantern") && (
          <button
            type="button"
            onClick={() => {
              const next = !moveFlowers;
              setMoveFlowers(next);
              window.dispatchEvent(new CustomEvent("garden:move-mode", { detail: next }));
            }}
            title="Drag flower labels to reposition them"
            className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-semibold shadow-xl border transition cursor-pointer ${
              moveFlowers
                ? "bg-[#263C2B] text-amber-50 border-amber-200/70 ring-2 ring-white"
                : "bg-white hover:bg-sky-50 text-[#183830] border-white"
            }`}
          >
            <Move className="w-3.5 h-3.5" />
            <span>{moveFlowers ? "Done Moving" : activeTheme === "sakura" ? "Move Lotuses" : activeTheme === "hk-lantern" ? "Move Lanterns" : "Move Flowers"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
