"use client";

import React from "react";
import { Volume2, VolumeX, Music } from "lucide-react";
import { useStudyAudio } from "./AudioContext";

export default function SidebarMiniPlayer() {
  const { source, playing, volume, selectSource, setVolume } = useStudyAudio();
  const isUnmuted = source === "rain" && playing && volume > 0;

  function handleToggleMute() {
    if (isUnmuted) {
      selectSource("off");
    } else {
      if (volume === 0) setVolume(0.6);
      selectSource("rain");
    }
  }

  return (
    <div className="mb-3 rounded-2xl bg-gradient-to-r from-sky-100/[0.16] to-cyan-100/[0.09] border border-cyan-100/25 p-2.5 backdrop-blur-xl shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full bg-white/15 border border-cyan-100/25 flex items-center justify-center shrink-0 text-cyan-100">
            <Music className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-cyan-200/65">Soundscape</p>
            <p className="text-xs font-medium text-amber-50 truncate">
              {isUnmuted ? "Ambient Music • On" : "Ambient Music • Muted"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleMute}
          title={isUnmuted ? "Mute ambient music" : "Unmute ambient music"}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer shrink-0 ${
            isUnmuted
              ? "bg-white text-[#183830] shadow"
              : "bg-white/10 hover:bg-white/20 text-cyan-100 border border-white/15"
          }`}
        >
          {isUnmuted ? <Volume2 className="w-3.5 h-3.5 text-[#183830]" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{isUnmuted ? "Mute" : "Unmute"}</span>
        </button>
      </div>

      {isUnmuted && (
        <div className="mt-2 pt-2 border-t border-white/15 flex items-center gap-2 px-1">
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            aria-label="Ambient music volume"
            className="w-full accent-white h-1 bg-white/20 rounded-lg cursor-pointer"
          />
        </div>
      )}
    </div>
  );
}
