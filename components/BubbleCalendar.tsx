"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { AppThemeId, loadActiveTheme } from "@/lib/appThemes";

interface CalendarEvent {
  id: string;
  title: string;
  date?: string;
  start_time?: string;
  description?: string | null;
  url?: string | null;
  all_day?: boolean;
}

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function BubbleCalendar({ expanded = false }: { expanded?: boolean }) {
  const supabase = useSupabaseClient();
  const [viewDate, setViewDate] = useState<Date | null>(null);
  const [today, setToday] = useState<Date | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newTime, setNewTime] = useState("09:00");
  const [isAllDay, setIsAllDay] = useState(false);
  const [poppingDate, setPoppingDate] = useState<string | null>(null);
  const popTimer = useRef<number | null>(null);
  const [activeTheme, setActiveTheme] = useState<AppThemeId>("koi-pond");
  const [weekStart, setWeekStart] = useState<number>(0);

  useEffect(() => {
    const now = new Date();
    setViewDate(now);
    setToday(now);
    setActiveTheme(loadActiveTheme());
    const savedWs = window.localStorage.getItem("planner2027_week_start");
    if (savedWs !== null) setWeekStart(Number(savedWs));
    const onTheme = (e: Event) => {
      const custom = e as CustomEvent<AppThemeId>;
      if (custom.detail) setActiveTheme(custom.detail);
    };
    const onWeekStart = (e: Event) => {
      const custom = e as CustomEvent<number>;
      if (typeof custom.detail === "number") setWeekStart(custom.detail);
    };
    window.addEventListener("app:theme-updated", onTheme);
    window.addEventListener("weekstart:updated", onWeekStart);
    return () => {
      window.removeEventListener("app:theme-updated", onTheme);
      window.removeEventListener("weekstart:updated", onWeekStart);
    };
  }, []);

  const year = viewDate ? viewDate.getFullYear() : 2026;
  const month = viewDate ? viewDate.getMonth() : 11;

  useEffect(() => {
    if (!supabase || !viewDate) return;
    let active = true;
    (async () => {
      const start = formatDate(new Date(year, month, 1));
      const end = formatDate(new Date(year, month + 1, 0));
      const { data } = await supabase
        .from("calendar_events")
        .select("*")
        .gte("start_time", `${start}T00:00:00`)
        .lte("start_time", `${end}T23:59:59`);
      if (active && data) setEvents(data);
    })();
    return () => {
      active = false;
    };
  }, [supabase, viewDate, year, month]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of events) {
      const raw = (e.start_time || e.date || "").slice(0, 10);
      if (!raw) continue;
      const list = map.get(raw) ?? [];
      list.push(e);
      map.set(raw, list);
    }
    return map;
  }, [events]);

  if (!viewDate || !today) return null;

  const todayObj = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const handleBubbleClick = (dateStr: string, past: boolean) => {
    if (past) return;
    setPoppingDate(dateStr);
    if (popTimer.current) clearTimeout(popTimer.current);
    popTimer.current = window.setTimeout(() => setPoppingDate(null), 420);
    setSelectedDate(dateStr);
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !selectedDate || !newTitle.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const startIso = isAllDay
      ? new Date(`${selectedDate}T00:00:00`).toISOString()
      : new Date(`${selectedDate}T${newTime || "09:00"}:00`).toISOString();
    const { data } = await supabase
      .from("calendar_events")
      .insert({
        title: newTitle.trim(),
        start_time: startIso,
        description: newDescription.trim() || null,
        url: newUrl.trim() || null,
        all_day: isAllDay,
        user_id: user.id,
      })
      .select("*")
      .single();
    if (data) {
      setEvents((prev) => [...prev, data]);
      window.dispatchEvent(new Event("calendar:updated"));
    }
    setNewTitle("");
    setNewDescription("");
    setNewUrl("");
    setIsAllDay(false);
  };

  const cells: (number | null)[] = [];
  const offset = (firstDay - weekStart + 7) % 7;
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className={`w-full ${expanded ? "p-6" : "max-w-sm p-4"} bg-[#07262C]/70 backdrop-blur-md border border-cyan-200/20 rounded-3xl shadow-xl`}>
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => setViewDate(new Date(year, month - 1, 1))}
          className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-cyan-100 transition"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <h3 className="text-xs font-semibold tracking-wider uppercase text-cyan-50">
          {viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </h3>
        <button
          onClick={() => setViewDate(new Date(year, month + 1, 1))}
          className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-cyan-100 transition"
          aria-label="Next month"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-cyan-200/60 mb-1.5">
        {Array.from({ length: 7 }, (_, idx) => ["S", "M", "T", "W", "T", "F", "S"][(weekStart + idx) % 7]).map((w, i) => (
          <div key={i}>{w}</div>
        ))}
      </div>

      <div className={`grid grid-cols-7 ${expanded ? "gap-x-3 gap-y-4 py-2" : "gap-1.5"} place-items-center`}>
        {cells.map((d, i) => {
          if (!d) return <div key={`e-${i}`} className="w-8 h-8" />;
          const cellDate = new Date(year, month, d);
          const dateStr = formatDate(cellDate);
          const past = cellDate < todayObj;
          const isToday = cellDate.getTime() === todayObj.getTime();
          const dayEvents = eventsByDate.get(dateStr) ?? [];
          const isPopping = poppingDate === dateStr;

          if (past) {
            return (
              <div
                key={dateStr}
                title="Passed"
                className="w-8 h-8 flex items-center justify-center text-[11px] text-cyan-100/25 select-none"
              >
                {d}
              </div>
            );
          }

          return (
            <button
              key={dateStr}
              onClick={() => handleBubbleClick(dateStr, past)}
              className={`relative w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-medium transition-transform duration-200 cursor-pointer ${
                isPopping ? "scale-125 opacity-80" : "hover:scale-110"
              }`}
            >
              {activeTheme === "garden" ? (
                <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full pointer-events-none">
                  <defs>
                    <linearGradient id={`leaf-grad-${d}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={isToday ? "#D9F99D" : "#BEF264"} stopOpacity="0.92" />
                      <stop offset="55%" stopColor={isToday ? "#86EFAC" : "#86CE65"} stopOpacity="0.86" />
                      <stop offset="100%" stopColor="#4D8B4E" stopOpacity="0.92" />
                    </linearGradient>
                  </defs>
                  {/* Light-green botanical leaf silhouette */}
                  <path
                    d="M 20 3 C 33 7, 36 22, 20 36 C 4 22, 7 7, 20 3 Z"
                    fill={`url(#leaf-grad-${d})`}
                    stroke={isToday ? "#FDE047" : "rgba(255, 253, 240, 0.78)"}
                    strokeWidth={isToday ? "1.8" : "1.2"}
                  />
                  {/* Delicate central midrib & side veins */}
                  <path
                    d="M 20 7 L 20 33 M 20 15 L 14 11 M 20 21 L 26 16 M 20 26 L 14 22"
                    fill="none"
                    stroke="rgba(255, 253, 240, 0.65)"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </svg>
              ) : activeTheme === "hk-lantern" ? (<svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full pointer-events-none"><rect x="13" y="3.5" width="14" height="2.5" rx="1" fill="#FBBF24" /><rect x="13" y="33.5" width="14" height="2.5" rx="1" fill="#FBBF24" /><line x1="20" y1="36" x2="20" y2="39.5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" /><rect x="6" y="6" width="28" height="27.5" rx="11" fill={isToday ? "#F97316" : "#DC2626"} fillOpacity="0.9" stroke={isToday ? "#FDE047" : "rgba(253,224,71,0.65)"} strokeWidth={isToday ? "1.8" : "1.1"} /></svg>) : activeTheme === "sakura" ? (
                <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full pointer-events-none">
                  <defs>
                    <radialGradient id={`lilypad-grad-${d}`} cx="38%" cy="32%" r="68%">
                      <stop offset="0%" stopColor={isToday ? "#64A38E" : "#4A8573"} stopOpacity="0.96" />
                      <stop offset="52%" stopColor={isToday ? "#397264" : "#2C6158"} stopOpacity="0.94" />
                      <stop offset="85%" stopColor="#1D4647" stopOpacity="0.96" />
                      <stop offset="100%" stopColor="#0F2A33" stopOpacity="0.98" />
                    </radialGradient>
                  </defs>
                  {/* Notched teal-emerald lily pad matching the lotus sprites */}
                  <path
                    d="M 20 20 L 34.5 11 A 17 17 0 1 0 36.8 18.5 Z"
                    fill={`url(#lilypad-grad-${d})`}
                    stroke={isToday ? "#FFD58A" : "#0F2A33"}
                    strokeWidth={isToday ? "1.8" : "1.4"}
                    strokeLinejoin="round"
                  />
                  {/* Subtle lily pad veins & dewdrop highlights */}
                  <path
                    d="M 20 20 L 9 11 M 20 20 L 7 23 M 20 20 L 17 34 M 20 20 L 29 31"
                    stroke="rgba(191, 230, 228, 0.28)"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                  <circle cx="13" cy="13" r="0.9" fill="#BFE6E4" opacity="0.7" />
                  <circle cx="27" cy="28" r="0.8" fill="#BFE6E4" opacity="0.6" />
                </svg>
              ) : (
              <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full pointer-events-none">
                <defs>
                  <linearGradient id={`irid-tl-${d}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F472B6" stopOpacity="0.95" />
                    <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.95" />
                    <stop offset="80%" stopColor="#A3E635" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#FDE047" stopOpacity="0.85" />
                  </linearGradient>
                  <linearGradient id={`irid-br-${d}`} x1="100%" y1="100%" x2="0%" y2="0%">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.9" />
                    <stop offset="50%" stopColor="#E879F9" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#FACC15" stopOpacity="0.85" />
                  </linearGradient>
                </defs>
                <circle
                  cx="20"
                  cy="20"
                  r="18"
                  fill={isToday ? "rgba(255, 255, 255, 0.28)" : "rgba(6, 30, 36, 0.35)"}
                  stroke={isToday ? "#FDBA74" : "rgba(255, 255, 255, 0.85)"}
                  strokeWidth={isToday ? "1.6" : "1.2"}
                />
                <path
                  d="M 7 18 A 13 13 0 0 1 22 7"
                  fill="none"
                  stroke={`url(#irid-tl-${d})`}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M 33 22 A 13 13 0 0 1 18 33"
                  fill="none"
                  stroke={`url(#irid-br-${d})`}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  d="M 10 14 A 10 10 0 0 1 16 9.5"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <circle cx="28.5" cy="27.5" r="1.1" fill="#FFFFFF" />
              </svg>
              )}

              <span className={`relative z-10 ${activeTheme === "garden" ? (isToday ? "text-[#16291A] font-extrabold" : "text-[#1B3320] font-semibold") : (isToday ? "text-amber-200 font-bold" : "text-white")}`}> {d} </span> {dayEvents.length > 0 && ( <span className="absolute -bottom-0.5 w-1.5 h-1.5 rounded-full bg-white text-[#183830] font-semibold z-10" /> )} </button> ); })} </div> {selectedDate && ( <div className="mt-3 pt-3 border-t border-cyan-200/15 text-xs"> <div className="flex items-center justify-between mb-1.5"> <span className="font-medium text-cyan-100">{selectedDate}</span> <button onClick={() => setSelectedDate(null)} className="text-cyan-200/60 hover:"> <X className="w-3.5 h-3.5" /> </button> </div> {(eventsByDate.get(selectedDate) ?? []).map((ev) => ( <p key={ev.id} className="text-[11px] text-cyan-50/90 mb-1"> • {ev.title} </p> ))} <form onSubmit={handleAddEvent} className="space-y-2 mt-2"> <div className="flex gap-1.5"> <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Event title..." required className="flex-1 min-w-0 bg-white/10 border border-cyan-200/20 rounded-lg px-2.5 py-1.5 text-[11px] placeholder:text-cyan-200/45 focus:outline-none focus:border-cyan-300" /> <button type="submit" className="px-3 py-1.5 rounded-lg bg-white hover:bg-sky-50 text-[11px] font-semibold text-[#183830] cursor-pointer" > Add </button> </div> <div className="flex flex-wrap items-center gap-2"> <button type="button" onClick={() => setIsAllDay((v) => !v)} className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                  isAllDay
                    ? "bg-amber-400/20 border-amber-300/40 text-amber-200"
                    : "bg-white/5 border-cyan-200/20 text-cyan-200/75 hover:text-white"
                }`}
              >
                All day
              </button>
              {!isAllDay && (
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="bg-white/10 border border-cyan-200/20 rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none focus:border-cyan-300"
                />
              )}
              <input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="URL (optional, https://...)"
                className="flex-1 min-w-[140px] bg-white/10 border border-cyan-200/20 rounded-lg px-2.5 py-1 text-[11px] text-white placeholder:text-cyan-200/45 focus:outline-none focus:border-cyan-300"
              />
            </div>

            <textarea
              rows={2}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Description (optional)..."
              className="w-full bg-white/10 border border-cyan-200/20 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder:text-cyan-200/45 focus:outline-none focus:border-cyan-300"
            />
          </form>
        </div>
      )}
    </div>
  );
}
