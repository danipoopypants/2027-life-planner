"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import SakuraTwilightCanvas from "./SakuraTwilightCanvas";
import HkLanternCanvas from "./HkLanternCanvas";
import { AudioProvider } from "./AudioContext";
import { AppThemeId, loadActiveTheme } from "@/lib/appThemes";

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideSidebar = pathname === "/login" || pathname === "/dashboard";
  const VideoTag = "video" as unknown as React.ElementType;
  const [activeTheme, setActiveTheme] = useState<AppThemeId>("koi-pond");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const current = loadActiveTheme();
    setActiveTheme(current);
    document.documentElement.setAttribute("data-theme", current);

    const onTheme = (e: Event) => {
      const custom = e as CustomEvent<AppThemeId>;
      if (custom.detail) {
        setActiveTheme(custom.detail);
        document.documentElement.setAttribute("data-theme", custom.detail);
      }
    };
    if (window.localStorage.getItem("planner2027_sidebar_collapsed") === "true") setSidebarCollapsed(true);
    const onSidebar = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setSidebarCollapsed(Boolean(custom.detail));
    };
    window.addEventListener("app:theme-updated", onTheme);
    window.addEventListener("sidebar:collapsed", onSidebar);
    return () => {
      window.removeEventListener("app:theme-updated", onTheme);
      window.removeEventListener("sidebar:collapsed", onSidebar);
    };
  }, []);

  return (
    <AudioProvider>
      <div className="relative flex flex-col min-h-screen w-full overflow-x-hidden text-white bg-transparent">
        {!hideSidebar && (
          <div className="fixed inset-0 -z-10">
            {activeTheme === "hk-lantern" ? (<div className="w-full h-full relative overflow-hidden bg-[#130D24]"><HkLanternCanvas backgroundOnly /><div className="fixed inset-0 bg-[#120A1E]/28 pointer-events-none" /></div>) : activeTheme === "sakura" ? (
              <div className="w-full h-full relative overflow-hidden bg-[#090F24]">
                <SakuraTwilightCanvas backgroundOnly />
                <div className="fixed inset-0 bg-[#0A091E]/30 pointer-events-none" />
              </div>
            ) : activeTheme === "garden" ? (
              <div className="w-full h-full relative overflow-hidden bg-[#B8DCE5]">
                <svg
                  viewBox="0 0 1440 900"
                  preserveAspectRatio="xMidYMid slice"
                  className="w-full h-full block"
                >
                  <defs>
                    <linearGradient id="gardenSky" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#B8DCE5" />
                      <stop offset="100%" stopColor="#DCEEF2" />
                    </linearGradient>
                  </defs>
                  <rect width="1440" height="900" fill="url(#gardenSky)" />
                  {/* Rolling folk-art hills */}
                  <path d="M0 190 Q430 110 935 205 Q1220 250 1440 170 L1440 900 L0 900 Z" fill="#A3B86C" />
                  <path d="M0 295 Q650 195 1440 315 L1440 900 L0 900 Z" fill="#E4BE58" />
                  <path d="M0 390 Q400 460 890 370 Q1220 315 1440 405 L1440 900 L0 900 Z" fill="#7BA168" />
                  <path d="M0 595 Q720 505 1440 610 L1440 900 L0 900 Z" fill="#54825A" />
                  {/* Stylized cottage & trees */}
                  <rect x="690" y="365" width="64" height="40" fill="#FAF6EC" />
                  <polygon points="684,365 722,340 760,365" fill="#5C4033" />
                  <rect x="716" y="385" width="10" height="20" fill="#E9C46A" />
                  <circle cx="380" cy="415" r="28" fill="#5E8B63" />
                  <rect x="377" y="438" width="6" height="22" fill="#3E2C23" />
                  <circle cx="1120" cy="400" r="26" fill="#2A6F68" />
                  <rect x="1117" y="422" width="6" height="22" fill="#3E2C23" />
                  <circle cx="1240" cy="640" r="32" fill="#2A6F68" />
                  <rect x="1237" y="666" width="6" height="24" fill="#3E2C23" />
                </svg>
                <div className="absolute inset-0 bg-[#142819]/20" />
              </div>
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#082E36] via-[#0E434E] to-[#09323B]">
                <VideoTag
                  src="/moodboard/koi-pond-loop.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-[#06242B]/55 backdrop-blur-[2px]" />
              </div>
            )}
          </div>
        )}
        <div className="flex flex-1 relative min-h-0">
          {!hideSidebar && <Sidebar />}
          <main className={`flex-1 overflow-y-auto min-h-0 transition-all duration-300 ${hideSidebar || sidebarCollapsed ? "md:pl-16" : "md:pl-64"}`}>
            {children}
          </main>
        </div>
      </div>
    </AudioProvider>
  );
}
