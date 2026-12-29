"use client";

import React, { useEffect, useState } from "react";
import { Check, Layers, Sparkles, X } from "lucide-react";
import { APP_THEMES, AppThemeId, loadActiveTheme, saveActiveTheme } from "@/lib/appThemes";

export default function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<AppThemeId>("koi-pond");

  useEffect(() => {
    const current = loadActiveTheme();
    setActiveId(current);
    document.documentElement.setAttribute("data-theme", current);

    const onTheme = (e: Event) => {
      const custom = e as CustomEvent<AppThemeId>;
      if (custom.detail) setActiveId(custom.detail);
    };
    window.addEventListener("app:theme-updated", onTheme);
    return () => window.removeEventListener("app:theme-updated", onTheme);
  }, []);

  function handleSelect(id: AppThemeId) {
    setActiveId(id);
    saveActiveTheme(id);
  }

  return (
    <div className="relative">
      {open && (
        <div className="fixed bottom-16 left-4 sm:left-16 z-40 w-[300px] sm:w-[340px] rounded-3xl bg-[#07262C]/92 backdrop-blur-2xl border border-cyan-100/30 p-4 shadow-2xl text-white space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-200" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-50">Themes</h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-cyan-200/80 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
            {APP_THEMES.map((theme) => {
              const isSelected = activeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleSelect(theme.id)}
                  className={`w-full flex items-center justify-between gap-3 rounded-2xl p-3 text-left border transition cursor-pointer ${
                    isSelected
                      ? "bg-white/15 border-white/60 shadow-lg"
                      : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex -space-x-1.5 shrink-0">
                      <span
                        className="w-5 h-5 rounded-full border border-white/40"
                        style={{ backgroundColor: theme.swatchPrimary }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-white/40"
                        style={{ backgroundColor: theme.swatchSecondary }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-white/40"
                        style={{ backgroundColor: theme.swatchAccent }}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-amber-50 truncate">{theme.name}</p>
                      <p className="text-[10px] text-cyan-100/70 truncate">{theme.tagline}</p>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-white text-[#183830] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 text-[#183830]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-white/5 border border-dashed border-cyan-200/25 px-3 py-2.5 flex items-center gap-2 text-[11px] text-cyan-100/75">
            <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
            <span>Ready to craft new themes—tell me the vibe you want next!</span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white hover:bg-sky-50 text-[#183830] text-xs font-semibold shadow-xl border border-white transition cursor-pointer"
      >
        <Layers className="w-4 h-4 text-[#183830]" />
        <span>Themes</span>
      </button>
    </div>
  );
}
