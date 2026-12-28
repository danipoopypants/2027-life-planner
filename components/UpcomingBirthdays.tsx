"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Cake, Plus, Sparkles, Trash2 } from "lucide-react";

type BirthdayItem = {
  id: string;
  person_name: string;
  birth_month: number;
  birth_day: number;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function evaluateBirthday(month: number, day: number) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisYearBday = new Date(today.getFullYear(), month - 1, day);
  const diffThisYear = Math.round((thisYearBday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  // Next occurrence (used for the rolling 30-day lookahead across year-end)
  const nextOccurrence = diffThisYear >= 0 ? thisYearBday : new Date(today.getFullYear() + 1, month - 1, day);
  const daysUntilNext = Math.round((nextOccurrence.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  return {
    diffThisYear,
    daysUntilNext,
    isNext30Days: daysUntilNext >= 0 && daysUntilNext <= 30,
    celebrated: diffThisYear < 0,
    isToday: diffThisYear === 0,
  };
}

export default function UpcomingBirthdays() {
  const supabase = useSupabaseClient();
  const [birthdays, setBirthdays] = useState<BirthdayItem[]>([]);
  const [name, setName] = useState("");
  const [month, setMonth] = useState<number>(1);
  const [day, setDay] = useState<number>(1);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    loadBirthdays();
  }, [supabase]);

  async function loadBirthdays() {
    if (!supabase) return;
    const { data } = await supabase.from("birthdays").select("id, person_name, birth_month, birth_day");
    if (data) setBirthdays(data as BirthdayItem[]);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !name.trim()) return;

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data: inserted, error } = await supabase
      .from("birthdays")
      .insert({
        user_id: userData.user.id,
        person_name: name.trim(),
        birth_month: month,
        birth_day: day,
        birth_year: null,
      })
      .select("id, person_name, birth_month, birth_day")
      .single();

    if (error) {
      alert("Could not save birthday: " + error.message);
      return;
    }
    if (inserted) setBirthdays((prev) => [...prev, inserted as BirthdayItem]);
    setName("");
    setMonth(1);
    setDay(1);
    setShowForm(false);
  }

  async function handleDelete(id: string) {
    if (!supabase) return;
    setBirthdays((prev) => prev.filter((b) => b.id !== id));
    await supabase.from("birthdays").delete().eq("id", id);
  }

  const maxDays = DAYS_IN_MONTH[month - 1] || 31;
  const evaluated = birthdays.map((b) => ({ ...b, ...evaluateBirthday(b.birth_month, b.birth_day) }));

  const next30List = evaluated
    .filter((b) => b.isNext30Days)
    .sort((a, b) => a.daysUntilNext - b.daysUntilNext);

  const thisYearList = [...evaluated].sort((a, b) => {
    if (a.celebrated !== b.celebrated) return a.celebrated ? 1 : -1;
    if (!a.celebrated) return a.diffThisYear - b.diffThisYear;
    return b.diffThisYear - a.diffThisYear;
  });

  return (
    <div className="w-full bg-[#07262C]/70 backdrop-blur-md border border-cyan-200/20 rounded-3xl p-4 shadow-xl space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cake className="w-4 h-4 text-amber-300" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-50">Birthdays</h3>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/15 border border-cyan-200/20 text-[11px] text-cyan-100 transition cursor-pointer"
        >
          <Plus className="w-3 h-3 text-amber-300" />
          Add
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="grid grid-cols-12 gap-2 pt-1">
          <input
            type="text"
            placeholder="Name..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="col-span-5 rounded-xl bg-white/5 border border-cyan-200/20 px-2.5 py-1.5 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
          />
          <select
            value={month}
            onChange={(e) => {
              const m = Number(e.target.value);
              setMonth(m);
              if (day > DAYS_IN_MONTH[m - 1]) setDay(DAYS_IN_MONTH[m - 1]);
            }}
            className="col-span-3 rounded-xl bg-[#0B353E] border border-cyan-200/20 px-2 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-300 cursor-pointer"
          >
            {MONTHS.map((mLabel, idx) => (
              <option key={mLabel} value={idx + 1}>
                {mLabel}
              </option>
            ))}
          </select>
          <select
            value={day}
            onChange={(e) => setDay(Number(e.target.value))}
            className="col-span-2 rounded-xl bg-[#0B353E] border border-cyan-200/20 px-2 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-300 cursor-pointer"
          >
            {Array.from({ length: maxDays }, (_, idx) => idx + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="col-span-2 rounded-xl bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] py-1.5 shadow cursor-pointer"
          >
            Save
          </button>
        </form>
      )}

      {birthdays.length === 0 ? (
        <p className="text-xs text-cyan-200/55 py-2 text-center">No birthdays saved yet. Click &ldquo;+ Add&rdquo; to add a month &amp; day.</p>
      ) : (
        <div className="space-y-3">
          {/* Spotlight Section: Next 30 Days */}
          {next30List.length > 0 && (
            <div className="rounded-2xl bg-amber-400/10 border border-amber-300/30 p-3 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-300" />
                Coming Up (Next 30 Days)
              </p>
              <div className="space-y-1.5">
                {next30List.map((b) => (
                  <div
                    key={`soon-${b.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#07262C]/75 border border-amber-200/20 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-amber-50 truncate">{b.person_name}</p>
                      <p className="text-[10px] text-amber-200/75">
                        {MONTHS[b.birth_month - 1]} {b.birth_day}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-400/20 text-amber-200 border border-amber-300/35 shrink-0">
                      {b.daysUntilNext === 0 ? "Today! 🎂" : b.daysUntilNext === 1 ? "Tomorrow" : `In ${b.daysUntilNext}d`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Full Current-Year List */}
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {thisYearList.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 group"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-amber-50 truncate">{b.person_name}</p>
                  <p className="text-[11px] text-cyan-200/70">
                    {MONTHS[b.birth_month - 1]} {b.birth_day}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {b.celebrated ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-400/15 text-emerald-200 border border-emerald-300/25">
                      Celebrated! 🎉
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-cyan-400/15 text-cyan-200 border border-cyan-300/20">
                      {b.isToday ? "Today! 🎂" : b.diffThisYear === 1 ? "Tomorrow" : `In ${b.diffThisYear}d`}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(b.id)}
                    className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
