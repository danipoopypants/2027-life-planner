"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Calendar, Check, ExternalLink, Link2, Plus, RefreshCw, Trash2, Upload, Video } from "lucide-react";

type ProviderId = "google" | "apple" | "microsoft";

interface CalendarFeed {
  id: string;
  provider: ProviderId;
  label: string;
  url: string;
  addedAt: string;
}

interface MeetingItem {
  id: string;
  title: string;
  start_time: string;
  description?: string | null;
  url?: string | null;
}

const PROVIDERS: { id: ProviderId; name: string; badge: string; placeholder: string; hint: string }[] = [
  {
    id: "google",
    name: "Google Calendar",
    badge: "Google Meet / Gmail",
    placeholder: "https://google.com",
    hint: "Google Calendar -> Settings -> Select calendar -> Integrate calendar -> Make available to public -> Public address in iCal format.",
  },
  {
    id: "apple",
    name: "Apple / iOS Calendar",
    badge: "iCloud / FaceTime",
    placeholder: "webcal://https://icloud.com...",
    hint: "iCloud.com Calendar -> Share icon next to calendar -> Enable Public Calendar -> Copy Link.",
  },
  {
    id: "microsoft",
    name: "Microsoft Teams / Outlook",
    badge: "Teams / Office 365",
    placeholder: "https://office365.com",
    hint: "Outlook Web -> Settings -> Calendar -> Shared calendars -> Publish a calendar -> Copy ICS link.",
  },
];

const FEEDS_KEY = "planner2027_meeting_feeds";

function extractJoinUrl(text?: string | null): string | null {
  if (!text) return null;
  const m = text.match(/https?:\/\/[^\s"<>]+(zoom\.us|meet\.google\.com|teams\.microsoft\.com|facetime\.apple\.com)[^\s"<>]*/i);
  if (m) return m[0];
  const anyUrl = text.match(/https?:\/\/[^\s"<>]+/i);
  return anyUrl ? anyUrl[0] : null;
}

function parseIcsEvents(icsText: string): { title: string; start_time: string; description: string; url: string | null }[] {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, "");
  const blocks = unfolded.split("BEGIN:VEVENT").slice(1);
  const out: { title: string; start_time: string; description: string; url: string | null }[] = [];

  for (const rawBlock of blocks) {
    const block = rawBlock.split("END:VEVENT")[0] || "";
    const getField = (name: string) => {
      const rx = new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, "mi");
      const m = block.match(rx);
      return m ? m[1].replace(/\\n/g, "\n").replace(/\\,/g, ",").trim() : "";
    };
    const summary = getField("SUMMARY") || "Untitled Meeting";
    const dtStart = getField("DTSTART");
    const desc = getField("DESCRIPTION");
    const loc = getField("LOCATION");
    const urlField = getField("URL");

    let iso = "";
    const mDateTime = dtStart.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
    const mDateOnly = dtStart.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (mDateTime) {
      const [, y, mo, d, h, mi, s, z] = mDateTime;
      iso = z === "Z" ? `${y}-${mo}-${d}T${h}:${mi}:${s}Z` : new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}`).toISOString();
    } else if (mDateOnly) {
      const [, y, mo, d] = mDateOnly;
      iso = new Date(`${y}-${mo}-${d}T09:00:00`).toISOString();
    }
    if (!iso) continue;

    const joinUrl = extractJoinUrl(urlField) || extractJoinUrl(loc) || extractJoinUrl(desc);
    out.push({
      title: summary,
      start_time: iso,
      description: [loc, desc].filter(Boolean).join(" - ").slice(0, 500),
      url: joinUrl,
    });
  }
  return out;
}

export default function MeetingsPage() {
  const supabase = useSupabaseClient();
  const [feeds, setFeeds] = useState<CalendarFeed[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<ProviderId>("google");
  const [feedLabel, setFeedLabel] = useState("");
  const [feedUrl, setFeedUrl] = useState("");
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(FEEDS_KEY) || "[]");
      if (Array.isArray(saved)) setFeeds(saved);
    } catch {}
  }, []);

  async function loadMeetings() {
    if (!supabase) return;
    const startIso = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data } = await supabase
      .from("calendar_events")
      .select("id, title, start_time, description, url")
      .gte("start_time", startIso)
      .order("start_time", { ascending: true })
      .limit(30);
    if (data) setMeetings(data);
  }

  useEffect(() => {
    loadMeetings();
  }, [supabase]);

  async function syncFeedUrl(url: string, label: string, feedId = "all") {
    if (!supabase) return;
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
      const incoming: { title: string; start_time: string; description: string; url: string | null; all_day: boolean }[] = json.events || [];
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setStatusMsg("Please sign in to sync meetings into your calendar.");
        return;
      }
      if (incoming.length === 0) {
        setStatusMsg(`Connected to ${label}, but no upcoming events were found in the next 6 months.`);
        return;
      }
      const { data: existing } = await supabase
        .from("calendar_events")
        .select("title, start_time")
        .gte("start_time", new Date(Date.now() - 48 * 3600 * 1000).toISOString());

      const seen = new Set((existing || []).map((e) => `${e.title}|${new Date(e.start_time).toISOString().slice(0, 16)}`));
      const fresh = incoming.filter((ev) => !seen.has(`${ev.title}|${new Date(ev.start_time).toISOString().slice(0, 16)}`));

      if (fresh.length > 0) {
        const rows = fresh.map((ev) => ({
          title: ev.title,
          start_time: ev.start_time,
          description: ev.description || null,
          url: ev.url,
          all_day: ev.all_day,
          user_id: user.id,
        }));
        const { error } = await supabase.from("calendar_events").insert(rows);
        if (error) throw error;
        window.dispatchEvent(new Event("calendar:updated"));
      }
      await loadMeetings();
      setStatusMsg(
        fresh.length > 0
          ? `Synced ${fresh.length} new meeting${fresh.length === 1 ? "" : "s"} from ${label}!`
          : `${label} is already up to date (${incoming.length} upcoming event${incoming.length === 1 ? "" : "s"} checked).`
      );
    } catch {
      setStatusMsg(`Failed to sync ${label}. Please verify the iCal link.`);
    } finally {
      setSyncingId(null);
    }
  }

  async function syncAllFeeds() {
    for (const f of feeds) {
      await syncFeedUrl(f.url, f.label, f.id);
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
      {
        id,
        provider: selectedProvider,
        label,
        url: cleanUrl,
        addedAt: new Date().toLocaleDateString(),
      },
    ];
    setFeeds(next);
    window.localStorage.setItem(FEEDS_KEY, JSON.stringify(next));
    setFeedLabel("");
    setFeedUrl("");
    await syncFeedUrl(cleanUrl, label, id);
  }

  function handleRemoveFeed(id: string) {
    const next = feeds.filter((f) => f.id !== id);
    setFeeds(next);
    window.localStorage.setItem(FEEDS_KEY, JSON.stringify(next));
  }

  async function handleIcsUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !supabase) return;
    setImporting(true);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = parseIcsEvents(text);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setStatusMsg("Please sign in to save imported meetings.");
        setImporting(false);
        return;
      }
      if (parsed.length === 0) {
        setStatusMsg("No events found in that .ics file.");
        setImporting(false);
        return;
      }
      const rows = parsed.slice(0, 60).map((ev) => ({
        title: ev.title,
        start_time: ev.start_time,
        description: ev.description || null,
        url: ev.url,
        all_day: false,
        user_id: user.id,
      }));
      const { error } = await supabase.from("calendar_events").insert(rows);
      if (error) throw error;
      window.dispatchEvent(new Event("calendar:updated"));
      await loadMeetings();
      setStatusMsg(`Imported ${rows.length} meeting${rows.length === 1 ? "" : "s"} into your calendar!`);
    } catch {
      setStatusMsg("Could not parse that .ics file. Please try exporting again.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  const activeMeta = PROVIDERS.find((p) => p.id === selectedProvider)!;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6 text-white">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Video className="w-6 h-6 text-amber-300" />
            Meetings & Calendar Sync
          </h1>
          <p className="text-xs sm:text-sm text-white/75 mt-1">
            Link your Google Calendar, Apple iOS Calendar, or Microsoft Teams / Outlook feed and manage upcoming video calls.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 rounded-full bg-white text-[#183830] px-4 py-2 text-xs font-semibold shadow-lg hover:bg-amber-50 cursor-pointer self-start">
          <Upload className="w-3.5 h-3.5" />
          {importing ? "Importing..." : "Import .ics File"}
          <input type="file" accept=".ics,text/calendar" onChange={handleIcsUpload} className="sr-only" />
        </label>
      </div>

      {statusMsg && (
        <div className="rounded-2xl border border-amber-200/35 bg-white/10 backdrop-blur-xl px-4 py-3 text-xs text-amber-100 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <section className="rounded-3xl bg-[#07262C]/80 border border-white/15 p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PROVIDERS.map((prov) => {
            const active = selectedProvider === prov.id;
            return (
              <button
                key={prov.id}
                type="button"
                onClick={() => setSelectedProvider(prov.id)}
                className={`text-left rounded-2xl border p-3.5 transition cursor-pointer ${
                  active ? "border-amber-300 bg-white/15 shadow-lg" : "border-white/15 bg-white/5 hover:bg-white/10"
                }`}
              >
                <div className="text-xs font-semibold text-white">{prov.name}</div>
                <div className="text-[11px] text-white/65 mt-0.5">{prov.badge}</div>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-white/75 bg-black/20 rounded-xl px-3.5 py-2.5 border border-white/10">
          <strong className="text-amber-200">How to find your link:</strong> {activeMeta.hint}
        </p>

        <form onSubmit={handleSaveFeed} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={feedLabel}
            onChange={(e) => setFeedLabel(e.target.value)}
            placeholder={`Label (e.g. Work ${activeMeta.name})`}
            className="sm:col-span-4 rounded-xl bg-black/25 border border-white/15 px-3.5 py-2 text-xs text-white placeholder-white/45 focus:outline-none focus:border-amber-300"
          />
          <input
            type="text"
            required
            value={feedUrl}
            onChange={(e) => setFeedUrl(e.target.value)}
            placeholder={activeMeta.placeholder}
            className="sm:col-span-6 rounded-xl bg-black/25 border border-white/15 px-3.5 py-2 text-xs text-white placeholder-white/45 focus:outline-none focus:border-amber-300"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-[#183830] font-semibold text-xs py-2 px-3 hover:bg-amber-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Link
          </button>
        </form>

        {feeds.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between"><span className="text-[11px] uppercase tracking-wider text-white/60 font-semibold">Connected Calendars</span><button type="button" onClick={syncAllFeeds} disabled={syncingId !== null} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-200 hover:text-white cursor-pointer disabled:opacity-50"><RefreshCw className={`w-3 h-3 ${syncingId ? "animate-spin" : ""}`} />{syncingId ? "Syncing..." : "Sync All Feeds"}</button></div>
            {feeds.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-3 rounded-xl bg-black/20 border border-white/10 px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-white flex items-center gap-2">
                    <Link2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">{f.label}</span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-white/10 text-amber-200">{f.provider}</span>
                  </div>
                  <div className="text-[11px] text-white/50 truncate mt-0.5">{f.url}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0"><button type="button" onClick={() => syncFeedUrl(f.url, f.label, f.id)} disabled={syncingId !== null} className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-medium text-amber-100 cursor-pointer disabled:opacity-50" title="Sync now"><RefreshCw className={`w-3 h-3 ${syncingId === f.id ? "animate-spin" : ""}`} />Sync</button><button
                  type="button"
                  onClick={() => handleRemoveFeed(f.id)}
                  className="p-1.5 rounded-lg text-white/60 hover:text-rose-300 hover:bg-white/10 cursor-pointer"
                  title="Remove calendar link"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button></div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl bg-[#07262C]/80 border border-white/15 p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-300" />
            Upcoming Meetings & Events
          </h2>
          <button
            type="button"
            onClick={loadMeetings}
            className="inline-flex items-center gap-1.5 text-xs text-white/75 hover:text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {meetings.length === 0 ? (
          <p className="text-xs text-white/65 py-4 text-center">
            No upcoming meetings yet. Import an .ics calendar file above or add an event on your Dashboard calendar!
          </p>
        ) : (
          <div className="space-y-2.5">
            {meetings.map((m) => {
              const dt = new Date(m.start_time);
              const joinHref = extractJoinUrl(m.url) || extractJoinUrl(m.description);
              return (
                <div key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-black/20 border border-white/10 px-4 py-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{m.title}</div>
                    <div className="text-xs text-amber-200/85 mt-0.5">
                      {dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} -{" "}
                      {dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                    </div>
                    {m.description && <div className="text-xs text-white/60 truncate mt-1">{m.description}</div>}
                  </div>
                  {joinHref && (
                    <a
                      href={joinHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#183830] px-3.5 py-1.5 text-xs font-semibold hover:bg-amber-50 shrink-0 self-start sm:self-center"
                    >
                      Join Call
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
