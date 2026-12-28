"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Calendar as CalendarIcon, Clock, ExternalLink, Trash2, X } from "lucide-react";

interface CalendarEvent {
  id: string;
  title: string;
  start_time: string;
  description?: string | null;
  url?: string | null;
  all_day?: boolean;
}

export default function UpcomingEvents() {
  const supabase = useSupabaseClient();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);

  async function fetchEvents() {
    if (!supabase) return;
    const todayIso = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
    const { data } = await supabase
      .from("calendar_events")
      .select("id, title, start_time, description, url, all_day")
      .gte("start_time", todayIso)
      .order("start_time", { ascending: true })
      .limit(12);
    if (data) setEvents(data as CalendarEvent[]);
  }

  useEffect(() => {
    if (!supabase) return;
    fetchEvents();
    const onSync = () => fetchEvents();
    window.addEventListener("calendar:updated", onSync);
    return () => window.removeEventListener("calendar:updated", onSync);
  }, [supabase]);

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
    if (activeEvent?.id === id) setActiveEvent(null);
    await supabase.from("calendar_events").delete().eq("id", id);
  };

  const formatRightBadge = (ev: CalendarEvent) => {
    const dt = new Date(ev.start_time);
    const datePart = dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    if (ev.all_day) return `${datePart} • All day`;
    const timePart = dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return `${datePart} • ${timePart}`;
  };

  return (
    <div className="bg-[#07262C]/70 backdrop-blur-md border border-cyan-200/20 rounded-3xl p-4 shadow-xl space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-amber-300" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-50">Upcoming Events</h3>
        </div>
        <span className="text-[11px] text-cyan-200/60">Click a date bubble above to add</span>
      </div>

      <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
        {events.length === 0 ? (
          <p className="text-xs text-cyan-200/55 text-center py-3">No upcoming events scheduled.</p>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              onClick={() => setActiveEvent(ev)}
              className="flex items-center justify-between gap-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-300/35 px-3.5 py-2.5 transition cursor-pointer group"
            >
              <span className="text-xs font-medium text-amber-50 truncate">{ev.title}</span>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-cyan-200/80 font-medium">{formatRightBadge(ev)}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(ev.id);
                  }}
                  title="Delete event"
                  className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {activeEvent && (
        <div
          onClick={() => setActiveEvent(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#07262C] border border-cyan-200/30 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs text-cyan-300 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(activeEvent.start_time).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}{" "}
                  •{" "}
                  {activeEvent.all_day
                    ? "All day"
                    : new Date(activeEvent.start_time).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                </p>
                <h4 className="text-lg font-semibold text-amber-50 mt-1">{activeEvent.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveEvent(null)}
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-cyan-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeEvent.description ? (
              <div className="space-y-1">
                <p className="text-[10px] uppercase tracking-wider text-cyan-200/65">Description</p>
                <p className="text-sm text-cyan-50/90 whitespace-pre-wrap leading-relaxed">{activeEvent.description}</p>
              </div>
            ) : (
              <p className="text-xs text-cyan-200/50 italic">No description added for this event.</p>
            )}

            {activeEvent.url && (
              <div className="pt-1">
                <a
                  href={activeEvent.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-300/30 text-xs font-medium text-cyan-100 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-cyan-300" />
                  Open Event Link
                </a>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => handleDelete(activeEvent.id)}
                className="inline-flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Event
              </button>
              <button
                type="button"
                onClick={() => setActiveEvent(null)}
                className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
