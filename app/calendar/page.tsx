"use client";

import React from "react";
import BubbleCalendar from "@/components/BubbleCalendar";
import UpcomingEvents from "@/components/UpcomingEvents";
import ReminderList from "@/components/ReminderList";
import UpcomingBirthdays from "@/components/UpcomingBirthdays";

export default function CalendarPage() {
  return (
    <div className="min-h-screen p-5 sm:p-8 text-white max-w-6xl space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/75">Schedule & Milestones</p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50 mt-1">Calendar</h1>
        <p className="text-xs text-cyan-100/70 mt-1">Explore your monthly bubble calendar alongside your reminders and upcoming birthdays.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Bubble Calendar + Upcoming Events */}
        <div className="lg:col-span-7 space-y-5">
          <BubbleCalendar expanded />
          <UpcomingEvents />
        </div>

        {/* Right Side: Reminder List + Upcoming Birthdays */}
        <div className="lg:col-span-5 space-y-5">
          <ReminderList />
          <UpcomingBirthdays />
        </div>
      </div>
    </div>
  );
}
