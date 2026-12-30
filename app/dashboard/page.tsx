"use client";

import React, { useEffect, useState } from "react";
import KoiPondCanvas from "@/components/KoiPondCanvas";
import GardenMeadowCanvas from "@/components/GardenMeadowCanvas";
import SakuraTwilightCanvas from "@/components/SakuraTwilightCanvas";
import HkLanternCanvas from "@/components/HkLanternCanvas";
import { AppThemeId, loadActiveTheme } from "@/lib/appThemes";
import CommandCenter from "@/components/CommandCenter";
import PondStickers from "@/components/PondStickers";
import KoiColorCustomizer from "@/components/KoiColorCustomizer";
import { ChevronDown, ChevronUp, PanelRightClose, PanelRightOpen } from "lucide-react";

export default function DashboardPage() {
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState<AppThemeId>("koi-pond");

  useEffect(() => {
    setActiveTheme(loadActiveTheme());
    const onTheme = (e: Event) => {
      const custom = e as CustomEvent<AppThemeId>;
      if (custom.detail) setActiveTheme(custom.detail);
    };
    window.addEventListener("app:theme-updated", onTheme);
    return () => window.removeEventListener("app:theme-updated", onTheme);
  }, []);

  // Lock body scroll on mobile when bottom sheet is open
  useEffect(() => {
    if (typeof window === "undefined") return;
    document.body.style.overflow = mobileSheetOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileSheetOpen]);

  return (
    <div className={`relative h-[100dvh] md:min-h-screen w-full overflow-hidden text-white flex flex-col md:flex-row ${activeTheme === "garden" ? "bg-[#7BA168]" : activeTheme === "sakura" ? "bg-[#13112B]" : activeTheme === "hk-lantern" ? "bg-[#130D24]" : "bg-[#06242B]"}`}>
      {/* Full-Bleed Theme Background */}
      {activeTheme === "koi-pond" ? (
        <>
          <video
            src="/moodboard/koi-pond-loop.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="fixed inset-0 w-full h-full object-cover opacity-90 pointer-events-none z-0"
          />
          <div className="fixed inset-0 bg-gradient-to-t from-[#062329]/35 via-transparent to-[#062329]/15 pointer-events-none z-0" />
        </>
      ) : null}

      {/* Primary Interactive Pond / Garden (Full Screen on Mobile, Left Pane on iPad/Desktop) */}
      <div className="flex-1 h-[100dvh] md:h-screen overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
        {activeTheme === "garden" ? <GardenMeadowCanvas /> : activeTheme === "sakura" ? <SakuraTwilightCanvas /> : activeTheme === "hk-lantern" ? <HkLanternCanvas /> : <KoiPondCanvas />}
        <PondStickers />
        <KoiColorCustomizer />
      </div>

      {/* iPad & Desktop Toggle Panel Pill (Unchanged) */}
      <button
        type="button"
        onClick={() => setPanelOpen((prev) => !prev)}
        className="hidden md:flex fixed top-4 right-4 z-30 items-center gap-2 px-3.5 py-2 rounded-full bg-white hover:bg-sky-50 text-[#183830] font-semibold border border-white text-xs shadow-xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 cursor-pointer"
      >
        {panelOpen ? (
          <>
            <PanelRightClose className="w-4 h-4 transition-transform duration-300" />
            <span>Hide Panel</span>
          </>
        ) : (
          <>
            <PanelRightOpen className="w-4 h-4 transition-transform duration-300" />
            <span>Open Planner</span>
          </>
        )}
      </button>

      {/* iPad & Desktop Right Column Command Center (Unchanged) */}
      <aside
        aria-hidden={!panelOpen}
        style={{ background: "transparent", backdropFilter: "none", WebkitBackdropFilter: "none", boxShadow: "none", border: "none" }} className={`hidden md:block relative z-20 shrink-0 overflow-hidden bg-transparent transition-[width,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          panelOpen
            ? "md:h-screen md:w-[400px] lg:w-[460px] xl:w-[500px] opacity-100 pointer-events-auto"
            : "md:h-screen md:w-0 opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`w-full md:w-[400px] lg:w-[460px] xl:w-[500px] md:h-screen md:overflow-y-auto no-scrollbar transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            panelOpen ? "translate-x-0 scale-100" : "translate-x-10 scale-[0.98]"
          }`}
        >
          <CommandCenter />
        </div>
      </aside>

      {/* Mobile-Only Bottom Trigger Pill to Open Dashboard Sheet */}
      {!mobileSheetOpen && (
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className="md:hidden fixed bottom-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/95 text-[#183830] font-semibold text-xs shadow-[0_8px_28px_rgba(4,24,32,0.45)] border border-white active:scale-95 transition cursor-pointer"
        >
          <ChevronUp className="w-4 h-4 text-[#183830]" />
          <span>View Dashboard</span>
        </button>
      )}

      {/* Mobile-Only Backdrop */}
      {mobileSheetOpen && (
        <div
          onClick={() => setMobileSheetOpen(false)}
          className="md:hidden fixed inset-0 z-30 bg-[#04181D]/45 backdrop-blur-[2px] transition-opacity"
        />
      )}

      {/* Mobile-Only Slide-Up Bottom Sheet for Dashboard Panels */}
      <div
        aria-hidden={!mobileSheetOpen}
        style={{
          background:
            "linear-gradient(165deg, rgba(225, 245, 255, 0.24) 0%, rgba(12, 54, 64, 0.78) 100%)",
        }}
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 h-[84dvh] rounded-t-3xl  border-cyan-100/40 backdrop-blur-2xl shadow-[0_-14px_40px_rgba(4,24,32,0.55)] flex flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mobileSheetOpen ? "translate-y-0 pointer-events-auto" : "translate-y-full pointer-events-none"
        }`}
      >
        {/* Drag Handle & Close Header */}
        <div
          onClick={() => setMobileSheetOpen(false)}
          className="shrink-0 pt-2.5 pb-2 px-4 flex flex-col items-center gap-1.5 border-b border-white/15 cursor-pointer"
        >
          <span className="w-10 h-1 rounded-full bg-white/45" />
          <div className="w-full flex items-center justify-between text-xs text-cyan-50/90">
            <span className="font-semibold tracking-wide">Dashboard</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[#183830] font-semibold text-[11px]">
              <ChevronDown className="w-3.5 h-3.5 text-[#183830]" />
              Pond
            </span>
          </div>
        </div>

        {/* Scrollable Command Center Inside Bottom Sheet */}
        <div className="flex-1 overflow-y-auto overscroll-contain pb-10">
          <CommandCenter />
        </div>
      </div>
    </div>
  );
}
