"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, ExternalLink, Link2, Plus, RefreshCw, Trash2, Upload, Video, X } from "lucide-react";

type ProviderId = "google" | "apple" | "microsoft";

interface CalendarFeed {
  id: string;
  provider: ProviderId;
  label: string;
  url: string;
  addedAt: string;
}

interface SyncedMeeting {
  id: string;
  provider: ProviderId;
  feedId: string;
  title: string;
  start_time: string;
  end_time: string;
  description?: string | null;
  url?: string | null;
}

const PROVIDERS: { id: ProviderId; name: string; badge: string; blockStyle: string; placeholder: string; hint: string }[] = [
  {
    id: "google",
    name: "Google Calendar",
    badge: "Google Meet / Gmail",
    blockStyle: "bg-sky-500/85 border-sky-200/80 text-white",
    placeholder: "https://google.com",
    hint: "Google Calendar -> Settings -> Select calendar -> Make available to public -> Public address in iCal format.",
  },
  {
    id: "apple",
    name: "Apple / iOS Calendar",
    badge: "iCloud / FaceTime",
    blockStyle: "bg-emerald-500/85 border-emerald-200/80 text-white",
    placeholder: "webcal://https://icloud.com...",
    hint: "iCloud.com Calendar -> Share icon next to calendar -> Enable Public Calendar -> Copy Link.",
  },
  {
    id: "microsoft",
    name: "Microsoft Teams / Outlook",
    badge: "Teams / Office 365",
    blockStyle: "bg-indigo-500/85 border-indigo-200/80 text-white",
    placeholder: "https://office365.com",
    hint: "Outlook Web -> Settings -> Calendar -> Shared calendars -> Publish a calendar -> Copy ICS link.",
  },
];

const FEEDS_KEY = "planner2027_meeting_feeds";
const MEETINGS_KEY = "planner2027_synced_meetings";
const AUTO_SYNC_KEY = "planner2027_meetings_autosync";
const START_HOUR = 0;
const END_HOUR = 23;
const HOUR_HEIGHT = 48;

function extractJoinUrl(text?: string | null): string | null {
  if (!text) return null;
  const m = text.match(/https?:\/\/[^\s"<>]+(zoom\.us|meet\.google\.com|teams\.microsoft\.com|facetime\.apple\.com)[^\s"<>]*/i);
  if (m) return m[0];
  const anyUrl = text.match(/https?:\/\/[^\s"<>]+/i);
  return anyUrl ? anyUrl[0] : null;
}

function parseLocalIcs(icsText: string, provider: ProviderId, feedId: string): SyncedMeeting[] {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, "");
  const blocks = unfolded.split("BEGIN:VEVENT").slice(1);
  const out: SyncedMeeting[] = [];

  for (const rawBlock of blocks) {
    const block = rawBlock.split("END:VEVENT")[0] || "";
    const getField = (name: string) => {
      const rx = new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, "mi");
      const m = block.match(rx);
      return m ? m[1].replace(/\\n/g, "\n").replace(/\\,/g, ",").trim() : "";
    };
    const summary = getField("SUMMARY") || "Untitled Meeting";
    const dtStart = getField("DTSTART");
    const dtEnd = getField("DTEND");
    const desc = getField("DESCRIPTION");
    const loc = getField("LOCATION");
    const urlField = getField("URL");

    const parseDt = (raw: string) => {
      const mDt = raw.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
      if (mDt) {
        const [, y, mo, d, h, mi, s, z] = mDt;
        return z === "Z" ? `${y}-${mo}-${d}T${h}:${mi}:${s}Z` : new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}`).toISOString();
      }
      const mDay = raw.match(/^(\d{4})(\d{2})(\d{2})$/);
      if (mDay) {
        const [, y, mo, d] = mDay;
        return new Date(`${y}-${mo}-${d}T09:00:00`).toISOString();
      }
      return null;
    };

    const startIso = parseDt(dtStart);
    if (!startIso) continue;
    const startTs = Date.parse(startIso);
    const endRaw = dtEnd ? parseDt(dtEnd) : null;
    const endIso = endRaw && Date.parse(endRaw) > startTs ? endRaw : new Date(startTs + 45 * 60 * 1000).toISOString();
    const joinUrl = extractJoinUrl(urlField) || extractJoinUrl(loc) || extractJoinUrl(desc);

    out.push({
      id: `${feedId}-${summary}-${startIso}`,
      provider,
      feedId,
      title: summary,
      start_time: startIso,
      end_time: endIso,
      description: [loc, desc].filter(Boolean).join(" - ").slice(0, 500),
      url: joinUrl,
    });
  }
  return out;
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function MeetingsPage() {
  const supabase = useSupabaseClient();
  const [feeds, setFeeds] = useState<CalendarFeed[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<ProviderId>("google");
  const [feedLabel, setFeedLabel] = useState("");
  const [feedUrl, setFeedUrl] = useState("");
  const [meetings, setMeetings] = useState<SyncedMeeting[]>([]);
  const [selectedMeeting, setSelectedMeeting] = useState<SyncedMeeting | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [weekStart, setWeekStart] = useState<number>(0);
  const [weekAnchor, setWeekAnchor] = useState<Date | null>(null);
  const [todayKey, setTodayKey] = useState<string>("");
  const [nowDate, setNowDate] = useState<Date | null>(null);
  const [autoSync, setAutoSync] = useState<boolean>(true);
  const [linkMenuOpen, setLinkMenuOpen] = useState<boolean>(false);
  const gridScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const now = new Date();
    setNowDate(now);
    setWeekAnchor(now);
    setTodayKey(dateKey(now));
    try {
      const savedFeeds = JSON.parse(window.localStorage.getItem(FEEDS_KEY) || "[]");
      if (Array.isArray(savedFeeds)) {
        setFeeds(savedFeeds);
        if (savedFeeds.length === 0) setLinkMenuOpen(true);
      }
      const savedMeetings = JSON.parse(window.localStorage.getItem(MEETINGS_KEY) || "[]");
      if (Array.isArray(savedMeetings)) setMeetings(savedMeetings);
      const savedWs = window.localStorage.getItem("planner2027_week_start");
      if (savedWs !== null) setWeekStart(Number(savedWs));
      const savedAuto = window.localStorage.getItem(AUTO_SYNC_KEY);
      if (savedAuto !== null) setAutoSync(savedAuto === "true");
    } catch {}

    const clockTimer = window.setInterval(() => {
      const tick = new Date();
      setNowDate(tick);
      setTodayKey(dateKey(tick));
    }, 30000);

    window.setTimeout(() => {
      if (gridScrollRef.current) {
        gridScrollRef.current.scrollTop = Math.max(0, (now.getHours() - 2) * HOUR_HEIGHT);
      }
    }, 100);

    const onWs = (e: Event) => {
      const custom = e as CustomEvent<number>;
      if (typeof custom.detail === "number") setWeekStart(custom.detail);
    };
    window.addEventListener("weekstart:updated", onWs);
    return () => {
      window.clearInterval(clockTimer);
      window.removeEventListener("weekstart:updated", onWs);
    };
  }, []);

  function saveMeetingsState(next: SyncedMeeting[]) {
    setMeetings(next);
    window.localStorage.setItem(MEETINGS_KEY, JSON.stringify(next));
  }

  useEffect(() => {
    if (!autoSync || feeds.length === 0) return;
    const runSilentSync = async () => {
      let updated = false;
      let latest = [...meetings];
      for (const f of feeds) {
        try {
          const res = await fetch("/api/meetings/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: f.url }),
          });
          if (!res.ok) continue;
          const json = await res.json();
          const rawEvents: { title: string; start_time: string; end_time: string; description: string; url: string | null }[] = json.events || [];
          const mapped: SyncedMeeting[] = rawEvents.map((ev, idx) => ({
            id: `${f.id}-${idx}-${ev.start_time}`,
            provider: f.provider,
            feedId: f.id,
            title: ev.title,
            start_time: ev.start_time,
            end_time: ev.end_time,
            description: ev.description,
            url: ev.url,
          }));
          latest = [...latest.filter((m) => m.feedId !== f.id), ...mapped];
          updated = true;
        } catch {}
      }
      if (updated) saveMeetingsState(latest);
    };
    runSilentSync();
    const id = window.setInterval(runSilentSync, 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [autoSync, feeds.length]);

  async function syncToSupabase(items: SyncedMeeting[]) {
    if (!supabase || items.length === 0) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: existing } = await supabase
      .from("calendar_events")
      .select("title, start_time")
      .gte("start_time", new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString());
    const seen = new Set((existing || []).map((e) => `${e.title}|${new Date(e.start_time).toISOString().slice(0, 16)}`));
    const fresh = items.filter((ev) => !seen.has(`${ev.title}|${new Date(ev.start_time).toISOString().slice(0, 16)}`));
    if (fresh.length > 0) {
      await supabase.from("calendar_events").insert(
        fresh.map((ev) => ({
          title: ev.title,
          start_time: ev.start_time,
          description: ev.description || null,
          url: ev.url || null,
          all_day: false,
          user_id: user.id,
        }))
      );
      window.dispatchEvent(new Event("calendar:updated"));
    }
  }

  async function syncFeedUrl(url: string, label: string, provider: ProviderId, feedId: string) {
    setSyncingId(feedId);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/meetings/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMsg(json.error || "Could not sync calendar feed.");
        return;
      }
      const rawEvents: { title: string; start_time: string; end_time: string; description: string; url: string | null }[] = json.events || [];
      const mapped: SyncedMeeting[] = rawEvents.map((ev, idx) => ({
        id: `${feedId}-${idx}-${ev.start_time}`,
        provider,
        feedId,
        title: ev.title,
        start_time: ev.start_time,
        end_time: ev.end_time,
        description: ev.description,
        url: ev.url,
      }));
      const kept = meetings.filter((m) => m.feedId !== feedId);
      saveMeetingsState([...kept, ...mapped]);
      await syncToSupabase(mapped);
      setStatusMsg(`Synced ${mapped.length} meeting${mapped.length === 1 ? "" : "s"} from ${label}!`);
    } catch {
      setStatusMsg(`Failed to sync ${label}. Please verify the public iCal link.`);
    } finally {
      setSyncingId(null);
    }
  }

  async function syncAllFeeds() {
    for (const f of feeds) {
      await syncFeedUrl(f.url, f.label, f.provider, f.id);
    }
  }

  async function handleSaveFeed(e: React.FormEvent) {
    e.preventDefault();
    if (!feedUrl.trim()) return;
    const providerMeta = PROVIDERS.find((p) => p.id === selectedProvider)!;
    const cleanUrl = feedUrl.trim();
    const label = feedLabel.trim() || providerMeta.name;
    const id = crypto.randomUUID();
    const next: CalendarFeed[] = [
      ...feeds,
      { id, provider: selectedProvider, label, url: cleanUrl, addedAt: new Date().toLocaleDateString() },
    ];
    setFeeds(next);
    window.localStorage.setItem(FEEDS_KEY, JSON.stringify(next));
    setFeedLabel("");
    setFeedUrl("");
    await syncFeedUrl(cleanUrl, label, selectedProvider, id);
  }

  function handleRemoveFeed(id: string) {
    const nextFeeds = feeds.filter((f) => f.id !== id);
    setFeeds(nextFeeds);
    window.localStorage.setItem(FEEDS_KEY, JSON.stringify(nextFeeds));
    saveMeetingsState(meetings.filter((m) => m.feedId !== id));
  }

  async function handleIcsUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = parseLocalIcs(text, selectedProvider, "manual-ics");
      if (parsed.length === 0) {
        setStatusMsg("No meetings found in that .ics file.");
        return;
      }
      const existingKeys = new Set(meetings.map((m) => `${m.title}|${m.start_time.slice(0, 16)}`));
      const fresh = parsed.filter((m) => !existingKeys.has(`${m.title}|${m.start_time.slice(0, 16)}`));
      saveMeetingsState([...meetings, ...fresh]);
      await syncToSupabase(fresh);
      setStatusMsg(`Imported ${fresh.length} meeting${fresh.length === 1 ? "" : "s"} into your weekly schedule!`);
    } catch {
      setStatusMsg("Could not parse that .ics file.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  const weekDays = useMemo(() => {
    const anchor = weekAnchor ?? new Date(2027, 0, 1);
    const base = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
    const diff = (base.getDay() - weekStart + 7) % 7;
    base.setDate(base.getDate() - diff);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return d;
    });
  }, [weekAnchor, weekStart]);

  const meetingsByDay = useMemo(() => {
    const map = new Map<string, SyncedMeeting[]>();
    for (const m of meetings) {
      const k = dateKey(new Date(m.start_time));
      const arr = map.get(k) ?? [];
      arr.push(m);
      map.set(k, arr);
    }
    return map;
  }, [meetings]);

  const hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);
  const activeMeta = PROVIDERS.find((p) => p.id === selectedProvider)!;
  if (!weekAnchor) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Video className="w-6 h-6 text-amber-300" />
            Meetings & Calendar Sync
          </h1>
          <p className="text-xs text-white/75 mt-0.5">
            Weekly schedule synced from Google, Apple iOS & Microsoft Teams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !autoSync;
              setAutoSync(next);
              window.localStorage.setItem(AUTO_SYNC_KEY, String(next));
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              autoSync
                ? "bg-emerald-400/20 border-emerald-300/60 text-emerald-100"
                : "bg-white/10 border-white/20 text-white/70 hover:text-white"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${autoSync ? "bg-emerald-300 animate-pulse" : "bg-white/40"}`} />
            Auto-Sync: {autoSync ? "On" : "Off"}
          </button>

          {feeds.length > 0 && (
            <button
              type="button"
              onClick={syncAllFeeds}
              disabled={syncingId !== null}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs font-semibold text-amber-100 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingId ? "animate-spin" : ""}`} />
              {syncingId ? "Syncing..." : "Sync Now"}
            </button>
          )}

          <button
            type="button"
            onClick={() => setLinkMenuOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#183830] px-4 py-1.5 text-xs font-semibold shadow-lg hover:bg-amber-50 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Link Calendars ({feeds.length})</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${linkMenuOpen ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-2xl border border-amber-200/35 bg-white/10 backdrop-blur-xl px-4 py-2.5 text-xs text-amber-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{statusMsg}</span>
          </div>
          <button type="button" onClick={() => setStatusMsg(null)} className="text-white/60 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {linkMenuOpen && (
        <section className="rounded-3xl bg-[#07262C]/90 border border-white/15 p-5 space-y-4 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-200">Connect External Calendars</span>
            <label className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-1 text-xs font-medium text-white cursor-pointer">
              <Upload className="w-3 h-3" />
              {importing ? "Importing..." : "Import .ics File"}
              <input type="file" accept=".ics,text/calendar" onChange={handleIcsUpload} className="sr-only" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PROVIDERS.map((prov) => {
              const active = selectedProvider === prov.id;
              return (
                <button
                  key={prov.id}
                  type="button"
                  onClick={() => setSelectedProvider(prov.id)}
                  className={`text-left rounded-2xl border p-3 transition cursor-pointer ${
                    active ? "border-amber-300 bg-white/15 shadow" : "border-white/15 bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <div className="text-xs font-semibold text-white">{prov.name}</div>
                  <div className="text-[11px] text-white/65 mt-0.5">{prov.badge}</div>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-white/75 bg-black/25 rounded-xl px-3.5 py-2 border border-white/10">
            <strong className="text-amber-200">How to find your link:</strong> {activeMeta.hint}
          </p>

          <form onSubmit={handleSaveFeed} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={feedLabel}
              onChange={(e) => setFeedLabel(e.target.value)}
              placeholder={`Label (e.g. Work ${activeMeta.name})`}
              className="sm:col-span-4 rounded-xl bg-black/25 border border-white/15 px-3 py-2 text-xs text-white placeholder-white/45 focus:outline-none focus:border-amber-300"
            />
            <input
              type="text"
              required
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
              placeholder={activeMeta.placeholder}
              className="sm:col-span-6 rounded-xl bg-black/25 border border-white/15 px-3 py-2 text-xs text-white placeholder-white/45 focus:outline-none focus:border-amber-300"
            />
            <button
              type="submit"
              disabled={syncingId !== null}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-[#183830] font-semibold text-xs py-2 px-3 hover:bg-amber-50 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              {syncingId ? "Syncing..." : "Link"}
            </button>
          </form>

          {feeds.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              {feeds.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-3 rounded-xl bg-black/20 border border-white/10 px-3.5 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-white flex items-center gap-2">
                      <Link2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span className="truncate">{f.label}</span>
                      <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-white/10 text-amber-200">{f.provider}</span>
                    </div>
                    <div className="text-[11px] text-white/50 truncate mt-0.5">{f.url}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => syncFeedUrl(f.url, f.label, f.provider, f.id)}
                      disabled={syncingId !== null}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-medium text-amber-100 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${syncingId === f.id ? "animate-spin" : ""}`} />
                      Sync
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFeed(f.id)}
                      className="p-1.5 rounded-lg text-white/60 hover:text-rose-300 hover:bg-white/10 cursor-pointer"
                      title="Remove calendar link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="rounded-3xl bg-[#07262C]/85 border border-white/15 overflow-hidden shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/15 bg-black/20">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-amber-300" />
            <h2 className="text-sm sm:text-base font-semibold text-white">
              {weekDays[0].toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekAnchor(new Date())}
              className="rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-1 text-xs font-medium text-white cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date(weekAnchor!);
                d.setDate(d.getDate() - 7);
                setWeekAnchor(d);
              }}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date(weekAnchor!);
                d.setDate(d.getDate() + 7);
                setWeekAnchor(d);
              }}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div ref={gridScrollRef} className="overflow-auto max-h-[560px]">
          <div className="min-w-[700px]">
            <div className="sticky top-0 z-30 grid grid-cols-[58px_repeat(7,minmax(0,1fr))] border-b border-white/15 bg-[#0A252C]/95 backdrop-blur-md">
              <div className="py-2.5 text-center text-[10px] font-medium text-white/40 border-r border-white/10">24H</div>
              {weekDays.map((d) => {
                const key = dateKey(d);
                const isToday = key === todayKey;
                return (
                  <div key={key} className="py-2 text-center border-r border-white/10 last:border-r-0">
                    <div className={`text-[10px] uppercase tracking-wider font-semibold ${isToday ? "text-amber-300" : "text-white/60"}`}>
                      {d.toLocaleDateString("en-US", { weekday: "short" })}
                    </div>
                    <div
                      className={`mx-auto mt-1 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        isToday ? "bg-amber-300 text-[#183830] shadow" : "text-white/90"
                      }`}
                    >
                      {d.getDate()}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="relative grid grid-cols-[58px_repeat(7,minmax(0,1fr))]" style={{ height: `${hours.length * HOUR_HEIGHT}px` }}>
              <div className="relative border-r border-white/10 bg-black/10">
                {hours.map((hr, idx) => (
                  <div
                    key={hr}
                    style={{ top: `${idx * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
                    className="absolute inset-x-0 pr-2 text-right text-[10px] text-white/50 -translate-y-1.5"
                  >
                    {hr === 0 ? "12 AM" : hr === 12 ? "12 PM" : hr > 12 ? `${hr - 12} PM` : `${hr} AM`}
                  </div>
                ))}
              </div>

              {weekDays.map((d) => {
                const key = dateKey(d);
                const isToday = key === todayKey;
                const dayList = meetingsByDay.get(key) ?? [];
                return (
                  <div
                    key={key}
                    className={`relative border-r border-white/10 last:border-r-0 ${isToday ? "bg-amber-300/[0.04]" : ""}`}
                  >
                    {hours.map((hr, idx) => (
                      <div
                        key={hr}
                        style={{ top: `${idx * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
                        className="absolute inset-x-0 border-b border-white/[0.07]"
                      />
                    ))}

                    {isToday && nowDate && (
                      <div
                        style={{
                          top: `${((nowDate.getHours() * 60 + nowDate.getMinutes()) / 60) * HOUR_HEIGHT}px`,
                        }}
                        className="absolute inset-x-0 z-20 flex items-center pointer-events-none"
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-400 -ml-1.5 shadow-[0_0_8px_rgba(251,113,133,0.9)]" />
                        <div className="flex-1 h-[2px] bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.8)]" />
                      </div>
                    )}

                    {dayList.map((m) => {
                      const sDate = new Date(m.start_time);
                      const eDate = new Date(m.end_time);
                      const startMins = sDate.getHours() * 60 + sDate.getMinutes();
                      const durMins = Math.max(30, Math.round((eDate.getTime() - sDate.getTime()) / 60000));
                      const topPx = (startMins / 60) * HOUR_HEIGHT + 1;
                      const heightPx = Math.max(24, Math.min(((24 * 60 - startMins) / 60) * HOUR_HEIGHT - 2, (durMins / 60) * HOUR_HEIGHT - 2));
                      const style = PROVIDERS.find((p) => p.id === m.provider)?.blockStyle || PROVIDERS[0].blockStyle;

                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMeeting(m)}
                          style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                          className={`absolute inset-x-1 rounded-lg border-l-4 px-2 py-1 text-left shadow-md overflow-hidden transition hover:brightness-110 cursor-pointer ${style}`}
                        >
                          <div className="text-[11px] font-semibold leading-tight truncate">{m.title}</div>
                          {heightPx >= 34 && (
                            <div className="text-[10px] opacity-85 truncate mt-0.5">
                              {sDate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {selectedMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setSelectedMeeting(null)}>
          <div
            className="w-full max-w-md rounded-3xl bg-[#0B2930] border border-white/20 p-5 text-white shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 text-amber-200 font-semibold">
                  {selectedMeeting.provider}
                </span>
                <h3 className="text-base font-bold mt-2">{selectedMeeting.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMeeting(null)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-amber-200">
              {new Date(selectedMeeting.start_time).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })} •{" "}
              {new Date(selectedMeeting.start_time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} -{" "}
              {new Date(selectedMeeting.end_time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            </div>
            {selectedMeeting.description && (
              <p className="text-xs text-white/75 bg-black/25 rounded-xl p-3 border border-white/10 max-h-32 overflow-y-auto">
                {selectedMeeting.description}
              </p>
            )}
            {selectedMeeting.url && (
              <a
                href={selectedMeeting.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full rounded-full bg-white text-[#183830] py-2.5 text-xs font-semibold hover:bg-amber-50 shadow-lg"
              >
                Join Video Call
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
