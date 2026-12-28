"use client";

import React, { useState } from "react";
import KoiPondCanvas from "@/components/KoiPondCanvas";
import CommandCenter from "@/components/CommandCenter";
import PondStickers from "@/components/PondStickers";
import KoiColorCustomizer from "@/components/KoiColorCustomizer";
import { PanelRightClose, PanelRightOpen } from "lucide-react";

export default function DashboardPage() {
  const [panelOpen, setPanelOpen] = useState(true);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#06242B] text-white flex flex-col lg:flex-row">
      {/* Full-Bleed Koi Pond Video Across the Entire Screen */}
      <video
        src="/moodboard/koi-pond-loop.mp4"
        autoPlay
        loop
        muted
        playsInline
        className="fixed inset-0 w-full h-full object-cover opacity-90 pointer-events-none z-0"
      />
      <div className="fixed inset-0 bg-gradient-to-t from-[#062329]/35 via-transparent to-[#062329]/15 pointer-events-none z-0" />

      {/* Left Interactive Koi Pond & Stickers */}
      <div className="relative z-10 flex-1 h-[480px] lg:h-screen overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
        <KoiPondCanvas />
        <PondStickers />
        <KoiColorCustomizer />
      </div>

      {/* Toggle Panel Pill */}
      <button
        type="button"
        onClick={() => setPanelOpen((prev) => !prev)}
        className="fixed top-4 right-4 z-30 flex items-center gap-2 px-3.5 py-2 rounded-full bg-white hover:bg-sky-50 text-[#183830] font-semibold border border-white text-xs shadow-xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 cursor-pointer"
      >
        {panelOpen ? (
          <>
            <PanelRightClose className="w-4 h-4 transition-transform duration-300" />
            <span className="hidden sm:inline">Hide Panel</span>
          </>
        ) : (
          <>
            <PanelRightOpen className="w-4 h-4 transition-transform duration-300" />
            <span>Open Planner</span>
          </>
        )}
      </button>

      {/* Transparent Right Column Holding Frosty Glass Cards Directly Over the Pond */}
      <aside
        aria-hidden={!panelOpen}
        className={`relative z-20 shrink-0 overflow-hidden bg-transparent transition-[width,max-height,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          panelOpen
            ? "w-full max-h-[2000px] lg:max-h-none lg:h-screen lg:w-[460px] xl:w-[500px] opacity-100 pointer-events-auto"
            : "w-full max-h-0 lg:max-h-none lg:h-screen lg:w-0 opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`w-full lg:w-[460px] xl:w-[500px] lg:h-screen lg:overflow-y-auto transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            panelOpen ? "translate-x-0 scale-100" : "translate-x-10 scale-[0.98]"
          }`}
        >
          <CommandCenter />
        </div>
      </aside>
    </div>
  );
}
