"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Hourglass, Plus, Trash2 } from "lucide-react";

interface CountdownItem {
  id: string;
  title: string;
  start_time: string;
}

export default function CountdownList() {
  const supabase = useSupabaseClient();
  const [items, setItems] = useState<CountdownItem[]>([]);
  const [title, setTitle] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date()); const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("calendar_events")
        .select("id, title, start_time")
        .eq("show_countdown", true)
        .order("start_time", { ascending: true });
      if (active && data) setItems(data);
    })();
    return () => {
      active = false;
    };
  }, [supabase]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !title.trim() || !targetDate) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const iso = new Date(`${targetDate}T00:00:00`).toISOString();
    const { data } = await supabase
      .from("calendar_events")
      .insert({
        title: title.trim(),
        start_time: iso,
        show_countdown: true,
        user_id: user.id,
      })
      .select("id, title, start_time")
      .single();

    if (data) {
      setItems((prev) =>
        [...prev, data].sort(
          (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
        )
      );
    }
    setTitle("");
    setTargetDate("");
  };

  const handleRemove = async (id: string) => {
    if (!supabase) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
    await supabase.from("calendar_events").delete().eq("id", id);
  };

  const formatCountdown = (iso: string) => {
    if (!now) return "..."; const diff = new Date(iso).getTime() - now.getTime();
    if (diff <= 0) return "Today!";
    const totalHours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    if (days === 0) return `${hours}h left`;
    return `${days}d ${hours}h`;
  };

  return (
    <div className="flex-1 min-w-[240px] bg-[#07262C]/70 backdrop-blur-md border border-cyan-200/20 rounded-3xl p-4 shadow-xl flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Hourglass className="w-4 h-4 text-cyan-300" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-50">
              Countdowns
            </h3>
          </div>
          <span className="text-[10px] text-cyan-200/60">Milestones</span>
        </div>

        <form onSubmit={handleAdd} className="space-y-2 mb-3">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Milestone or exam..."
              className="flex-1 min-w-0 bg-white/10 border border-cyan-200/20 rounded-xl px-2.5 py-1.5 text-xs text-white placeholder:text-cyan-200/45 focus:outline-none focus:border-cyan-300"
            />
            <button
              type="submit"
              className="px-2.5 py-1.5 rounded-xl bg-white text-[#183830] font-semibold hover:bg-sky-50 transition cursor-pointer"
              aria-label="Add countdown"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <input
            type="date"
            required
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full bg-white/10 border border-cyan-200/20 rounded-xl px-2.5 py-1 text-[11px] text-cyan-100 focus:outline-none [color-scheme:dark]"
          />
        </form>

        <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {items.length === 0 && (
            <li className="text-xs text-cyan-200/50">
              Add a date above to start a live countdown!
            </li>
          )}
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/5 border border-cyan-200/10 group"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-cyan-50 truncate">{item.title}</p>
                <p className="text-[10px] text-cyan-200/60">
                  {new Date(item.start_time).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-full bg-white text-[#183830] font-semibold/25 border border-white/50 text-[11px] font-semibold text-amber-200">
                  {formatCountdown(item.start_time)}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                  aria-label="Delete countdown"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
