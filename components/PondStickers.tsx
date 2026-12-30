"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { AppThemeId, loadActiveTheme } from "@/lib/appThemes";
import { HkSkyMode, HK_SKY_MODE_KEY, loadHkSkyMode } from "./HkLanternCanvas";
import { Check, Minus, Plus, RotateCw, Sparkles, Sticker, Maximize2, Minimize2, Sun, Moon, Clock, Trash2 } from "lucide-react";

interface StickerItem {
  id: string;
  storage_path: string;
  image_url: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  frame_style: "polaroid" | "circle" | "cutout";
}

export default function PondStickers() {
  const supabase = useSupabaseClient();
  const [stickers, setStickers] = useState<StickerItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTheme, setActiveTheme] = useState<AppThemeId>("koi-pond");
  const [hkSkyMode, setHkSkyMode] = useState<HkSkyMode>("auto");

  useEffect(() => {
    setActiveTheme(loadActiveTheme());
    setHkSkyMode(loadHkSkyMode());
    const onTheme = (e: Event) => {
      const custom = e as CustomEvent<AppThemeId>;
      if (custom.detail) setActiveTheme(custom.detail);
    };
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener("app:theme-updated", onTheme);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("app:theme-updated", onTheme);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);

  function changeHkSkyMode(next: HkSkyMode) {
    setHkSkyMode(next);
    window.localStorage.setItem(HK_SKY_MODE_KEY, next);
    window.dispatchEvent(new CustomEvent("hk:sky-mode-updated", { detail: next }));
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {}
  }
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("pond_stickers").select("*").eq("user_id", user.id).order("created_at", { ascending: true });
      if (active && data) setStickers(data as StickerItem[]);
    })();
    return () => { active = false; };
  }, [supabase]);

  const persist = async (id: string, patch: Partial<StickerItem>) => {
    if (!supabase) return;
    await supabase.from("pond_stickers").update(patch).eq("id", id);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !supabase) return;
    setUploading(true);
    setError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const clean = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const path = `${user.id}/stickers/${clean}`; const { error: upErr } = await supabase.storage.from("moodboards").upload(path, file, { upsert: true }); if (upErr) throw upErr; const { data: pub } = supabase.storage.from("moodboards").getPublicUrl(path); const rots = [-6, 4, -3, 7, -5]; const { data: row, error: insErr } = await supabase.from("pond_stickers").insert({ user_id: user.id, storage_path: path, image_url: pub.publicUrl, x: 120 + (stickers.length % 4) * 45, y: 110 + (stickers.length % 3) * 55, scale: 1, rotation: rots[stickers.length % 5], frame_style: "polaroid", }).select("*").single(); if (insErr) throw insErr; if (row) { setStickers((prev) => [...prev, row as StickerItem]); setSelectedId(row.id); } } catch (err) { setError((err as Error)?.message || "Upload failed"); } finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; } }; const onDown = (e: React.PointerEvent<HTMLDivElement>, item: StickerItem) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setSelectedId(item.id); dragRef.current = { id: item.id, startX: e.clientX, startY: e.clientY, origX: item.x, origY: item.y }; }; const onMove = (e: React.PointerEvent<HTMLDivElement>) => { if (!dragRef.current) return; const { id, startX, startY, origX, origY } = dragRef.current; const nx = Math.max(20, origX + (e.clientX - startX)); const ny = Math.max(20, origY + (e.clientY - startY)); setStickers((prev) => prev.map((s) => (s.id === id ? { ...s, x: nx, y: ny } : s))); }; const onUp = async () => { if (!dragRef.current) return; const { id } = dragRef.current; dragRef.current = null; const found = stickers.find((s) => s.id === id); if (found) await persist(id, { x: found.x, y: found.y }); }; const adjust = async (item: StickerItem, patch: Partial<StickerItem>) => { setStickers((prev) => prev.map((s) => (s.id === item.id ? { ...s, ...patch } : s))); await persist(item.id, patch); }; const cycleFrame = (item: StickerItem) => { const order: StickerItem["frame_style"][] = ["polaroid", "circle", "cutout"]; const next = order[(order.indexOf(item.frame_style) + 1) % order.length]; adjust(item, { frame_style: next }); }; const remove = async (item: StickerItem) => { if (!supabase) return; setStickers((prev) => prev.filter((s) => s.id !== item.id)); if (selectedId === item.id) setSelectedId(null); await supabase.storage.from("moodboards").remove([item.storage_path]); await supabase.from("pond_stickers").delete().eq("id", item.id); }; const ImgTag = "img" as unknown as React.ElementType; return ( <> <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" /> <div className="fixed top-4 left-4 z-30 flex items-center gap-2">
        <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#07262C]/80 hover:bg-white text-cyan-50 hover:text-[#183830] font-semibold backdrop-blur-md border border-cyan-200/30 text-xs shadow-xl transition cursor-pointer group">
          <Sticker className="w-3.5 h-3.5 text-cyan-300 group-hover:text-[#183830]" />
          <span>{uploading ? "Adding..." : "Add Sticker"}</span>
        </button>
        <button type="button" onClick={toggleFullscreen} title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"} className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#07262C]/80 hover:bg-white text-cyan-50 hover:text-[#183830] font-semibold backdrop-blur-md border border-cyan-200/30 text-xs shadow-xl transition cursor-pointer group">
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-amber-200 group-hover:text-[#183830]" /> : <Maximize2 className="w-3.5 h-3.5 text-amber-200 group-hover:text-[#183830]" />}
          <span>{isFullscreen ? "Exit Fullscreen" : "Fullscreen"}</span>
        </button>
        {activeTheme === "hk-lantern" && (
          <div className="flex items-center rounded-full bg-[#07262C]/80 backdrop-blur-md border border-cyan-200/30 p-0.5 shadow-xl">
            {(
              [
                { id: "auto", label: "Auto", Icon: Clock },
                { id: "light", label: "Light", Icon: Sun },
                { id: "dark", label: "Dark", Icon: Moon },
              ] as { id: HkSkyMode; label: string; Icon: React.ElementType }[]
            ).map(({ id, label, Icon }) => {
              const active = hkSkyMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => changeHkSkyMode(id)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-white text-[#183830] shadow"
                      : "text-cyan-50/85 hover:text-white"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div> {error && <div className="fixed top-16 left-4 z-30 bg-rose-950/90 border border-rose-400/40 text-xs text-rose-200 px-3 py-1.5 rounded-xl">{error}</div>} {stickers.map((item) => { const sel = selectedId === item.id; const frame = item.frame_style === "polaroid" ? "p-2 pb-5 bg-[#FAF7F2] rounded-lg shadow-2xl" : item.frame_style === "circle" ? "p-1.5 bg-white/90 rounded-full shadow-2xl" : "drop-shadow-xl"; const imgCls = item.frame_style === "circle" ? "w-full h-24 object-cover pointer-events-none rounded-full" : item.frame_style === "polaroid" ? "w-full h-24 object-cover pointer-events-none rounded-sm" : "w-full h-24 object-cover pointer-events-none rounded-xl"; return ( <div key={item.id} onPointerDown={(e) => onDown(e, item)} onPointerMove={onMove} onPointerUp={onUp} style={{ left:`${item.x}px`, top: `${item.y}px`, transform: `scale(${item.scale}) rotate(${item.rotation}deg)`, width: "116px" }} className={`absolute z-20 touch-none select-none cursor-grab active:cursor-grabbing ${sel ? "ring-2 ring-cyan-300 ring-offset-2 ring-offset-transparent" : ""}`}>
            <div className={frame}><ImgTag src={item.image_url} alt="Sticker" draggable={false} className={imgCls} /></div>
            {sel && (
              <div onPointerDown={(e) => e.stopPropagation()} className="absolute -bottom-9 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-[#07262C]/95 backdrop-blur-md border border-cyan-200/30 rounded-full px-2 py-1 shadow-xl">
                <button type="button" onClick={() => adjust(item, { scale: Math.max(0.55, item.scale - 0.15) })} className="p-1 hover:text-cyan-300" title="Smaller"><Minus className="w-3 h-3" /></button>
                <button type="button" onClick={() => adjust(item, { scale: Math.min(2.2, item.scale + 0.15) })} className="p-1 hover:text-cyan-300" title="Larger"><Plus className="w-3 h-3" /></button>
                <button type="button" onClick={() => adjust(item, { rotation: (item.rotation + 10) % 360 })} className="p-1 hover:text-cyan-300" title="Tilt"><RotateCw className="w-3 h-3" /></button>
                <button type="button" onClick={() => cycleFrame(item)} className="p-1 hover:text-amber-300" title="Frame style"><Sparkles className="w-3 h-3" /></button>
                <button type="button" onClick={() => remove(item)} className="p-1 hover:text-rose-300" title="Delete"><Trash2 className="w-3 h-3" /></button>
                <button type="button" onClick={() => setSelectedId(null)} className="p-1 text-emerald-300 hover:text-emerald-200" title="Confirm"><Check className="w-3.5 h-3.5" /></button>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
