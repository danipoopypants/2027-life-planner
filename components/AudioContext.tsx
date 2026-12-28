"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";

export type SoundSource = "off" | "rain" | "classical" | "jazz" | "embed";

interface AudioState {
  source: SoundSource;
  playing: boolean;
  volume: number;
  embedUrl: string | null;
  rawLink: string;
  trackTitle: string;
  trackSubtitle: string;
  selectSource: (src: SoundSource) => void;
  togglePlay: () => void;
  skipNext: () => void;
  setVolume: (v: number) => void;
  saveMusicLink: (raw: string) => Promise<boolean>;
}

const Ctx = createContext<AudioState | null>(null);

export function toEmbedUrl(raw: string): { embed: string; label: string } | null {
  const url = raw.trim();
  if (!url) return null;
  if (url.includes("spotify.com")) {
    const norm = url.replace("://spotify.com", "://https://spotify.com");
    return { embed: norm.replace("https://spotify.com", "https://spotify.com"), label: "Spotify Playlist" };
  }
  if (url.includes("https://apple.com")) {
    return { embed: url.replace("https://apple.com", "https://apple.com"), label: "Apple Music" };
  }
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com") || u.hostname.includes("youtu.be")) {
      const list = u.searchParams.get("list");
      if (list) return { embed: `https://youtube.com{list}&autoplay=1`, label: "YouTube Music" };
      const v = u.hostname === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v");
      if (v) return { embed: `https://youtube.com{v}?autoplay=1`, label: "YouTube Music" };
    }
  } catch {}
  return null;
}

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const supabase = useSupabaseClient();
  const [source, setSource] = useState<SoundSource>("off");
  const [playing, setPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.4);
  const [rawLink, setRawLink] = useState("");
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [embedLabel, setEmbedLabel] = useState("Connected Playlist");
  const [skipTick, setSkipTick] = useState(0);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("user_settings").select("music_link").eq("user_id", user.id).maybeSingle();
      if (active && data?.music_link) {
        setRawLink(data.music_link);
        const parsed = toEmbedUrl(data.music_link);
        if (parsed) { setEmbedUrl(parsed.embed); setEmbedLabel(parsed.label); }
      }
    })();
    return () => { active = false; };
  }, [supabase]);

  const stopWebAudio = () => {
    if (audioElRef.current) { audioElRef.current.pause(); audioElRef.current = null; }
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (ctxRef.current) { ctxRef.current.close().catch(() => {}); ctxRef.current = null; }
    gainRef.current = null;
  };

  useEffect(() => {
    stopWebAudio();
    if (!playing || source === "off" || source === "embed") return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
    ctxRef.current = ctx; gainRef.current = master;

    if (source === "rain") {
      ctx.close().catch(() => {});
      ctxRef.current = null;
      const audio = new Audio("/audio/ambient.m4a");
      audio.loop = true;
      audio.volume = volume;
      audio.play().catch(() => {});
      audioElRef.current = audio;
    } else {
      const chords = source === "classical"
        ? [[261.63, 329.63, 392.0, 523.25], [220.0, 261.63, 329.63, 440.0], [174.61, 220.0, 261.63, 349.23], [196.0, 246.94, 293.66, 392.0]]
        : [[261.63, 329.63, 392.0, 493.88, 587.33], [293.66, 349.23, 440.0, 523.25, 659.25], [196.0, 246.94, 349.23, 440.0, 493.88], [261.63, 329.63, 392.0, 493.88, 659.25]];
      let step = skipTick;
      const playChord = () => {
        if (!ctxRef.current || !gainRef.current) return;
        const now = ctx.currentTime;
        const notes = chords[step % chords.length]; step++;
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator(); const g = ctx.createGain();
          osc.type = source === "classical" ? "sine" : "triangle";
          osc.frequency.setValueAtTime(freq, now + idx * 0.14);
          g.gain.setValueAtTime(0.0001, now + idx * 0.14);
          g.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.35);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
          osc.connect(g); g.connect(master);
          osc.start(now + idx * 0.14); osc.stop(now + 3.8);
        });
      };
      playChord(); timerRef.current = window.setInterval(playChord, 3600);
    }
    return () => stopWebAudio();
  }, [playing, source, skipTick]);

  const selectSource = (src: SoundSource) => {
    if (src === "off") { setPlaying(false); setSource("off"); return; }
    setSource(src); setPlaying(true);
  };

  const togglePlay = () => {
    if (source === "off") {
      setSource(embedUrl ? "embed" : "rain");
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  };

  const skipNext = () => {
    const order: SoundSource[] = embedUrl ? ["rain", "classical", "jazz", "embed"] : ["rain", "classical", "jazz"];
    setSource(order[(order.indexOf(source) + 1) % order.length]);
    setPlaying(true);
    setSkipTick((t) => t + 1);
  };

  const setVolume = (v: number) => {
    setVolumeState(v);
    if (audioElRef.current) audioElRef.current.volume = v;
    if (gainRef.current) gainRef.current.gain.value = v;
  };

  const saveMusicLink = async (raw: string) => {
    const parsed = toEmbedUrl(raw);
    if (!parsed) return false;
    setRawLink(raw.trim());
    setEmbedUrl(parsed.embed);
    setEmbedLabel(parsed.label);
    setSource("embed");
    setPlaying(true);
    if (supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("user_settings").upsert({ user_id: user.id, music_link: raw.trim(), updated_at: new Date().toISOString() });
      }
    }
    return true;
  };

  const trackTitle =
    source === "rain" ? "Ambient Music" :
    source === "classical" ? "Classical Piano" :
    source === "jazz" ? "Late-Night Jazz" :
    source === "embed" ? embedLabel :
    embedUrl ? `${embedLabel} (Paused)` : "No Audio Playing";

  const trackSubtitle =
    source === "embed" ? "Click play inside player if paused" :
    source !== "off" ? "Pond Soundscape" :
    embedUrl ? "Press Play above" : "Connect in Settings";

  return (
    <Ctx.Provider value={{ source, playing, volume, embedUrl, rawLink, trackTitle, trackSubtitle, selectSource, togglePlay, skipNext, setVolume, saveMusicLink }}>
      {children}
    </Ctx.Provider>
  );
}

export function useStudyAudio() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStudyAudio must be used inside AudioProvider");
  return ctx;
}
