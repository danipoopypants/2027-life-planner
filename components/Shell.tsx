"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import { AudioProvider } from "./AudioContext";

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideSidebar = pathname === "/login" || pathname === "/dashboard";
  const VideoTag = "video" as unknown as React.ElementType;

  return (
    <AudioProvider>
      <div className="relative flex flex-col min-h-screen w-full overflow-x-hidden text-white">
        {!hideSidebar && (
          <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#082E36] via-[#0E434E] to-[#09323B]">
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
        <div className="flex flex-1 relative min-h-0">
          {!hideSidebar && <Sidebar />}
          <main className={`flex-1 overflow-y-auto min-h-0 ${hideSidebar ? "" : "md:pl-64"}`}>
            {children}
          </main>
        </div>
      </div>
    </AudioProvider>
  );
}
