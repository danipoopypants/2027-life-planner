"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import BubbleCalendar from "./BubbleCalendar";
import CountdownList from "./CountdownList";
import ReminderList from "./ReminderList";
import UpcomingEvents from "./UpcomingEvents";
import NotesScratchpad from "./NotesScratchpad";

export default function CommandCenter() {
  const supabase = useSupabaseClient();
  const [now, setNow] = useState<Date | null>(null);
  const [displayName, setDisplayName] = useState("Dani");

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      const meta = (data.user?.user_metadata?.full_name as string) || (data.user?.user_metadata?.name as string);
      if (meta && meta.trim()) setDisplayName(meta.trim());
    });
    const onProfile = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail && custom.detail.trim()) setDisplayName(custom.detail.trim());
    };
    window.addEventListener("profile:updated", onProfile);
    return () => window.removeEventListener("profile:updated", onProfile);
  }, [supabase]);

  return (
    <div className="p-4 sm:p-5 pt-14 lg:pt-14 flex flex-col gap-3.5 text-white">
      {/* Clean Editorial Welcome Header */}
      <header className="bg-[#0B3942]/65 backdrop-blur-md border border-cyan-200/20 rounded-2xl px-5 py-4 shadow-lg">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/75">
          {now
            ? now.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })
            : "Welcome"}
        </p>
        <h1 style={{ fontFamily: "var(--font-calligraphy), sans-serif" }} className="text-3xl sm:text-4xl tracking-tight font-normal tracking-normal mt-1 text-amber-50 drop-shadow-sm">
          Welcome, {displayName}
        </h1>
      </header>

      {/* Row 1: Compact Bubble Calendar + Countdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
        <BubbleCalendar />
        <CountdownList />
      </div>

      {/* Row 2: Reminders + Upcoming Events */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
        <ReminderList />
        <UpcomingEvents />
      </div>

      {/* Row 3: Elongated Horizontal Notes at Bottom */}
      <div className="w-full">
        <NotesScratchpad />
      </div>
    </div>
  );
}
