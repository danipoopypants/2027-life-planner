"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSupabaseClient } from "@/lib/supabase/client";
import { ArrowLeft, Check, Flame, Palette, Plus, Sparkles, Trash2, X } from "lucide-react";

type HabitLevel = {
  id: string;
  label: string;
  color: string;
};

type Habit = {
  id: string;
  name: string;
  icon: string;
  levels: HabitLevel[];
  created_at: string;
};

type HabitLog = {
  id: string;
  habit_id: string;
  log_date: string;
  level_id: string;
};

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PRESET_COLORS = ["#A78BFA", "#F472B6", "#60A5FA", "#FACC15", "#34D399", "#FB923C", "#22D3EE", "#F87171"];
const PRESET_ICONS = ["📚", "🌙", "💪", "💧", "🧘", "✍️", "🏃", "✨"];

function isValidDay(year: number, monthIdx: number, day: number) {
  const d = new Date(year, monthIdx, day);
  return d.getFullYear() === year && d.getMonth() === monthIdx && d.getDate() === day;
}

function toDateStr(year: number, monthIdx: number, day: number) {
  return `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export default function HabitsPage() {
  const supabase = useSupabaseClient();
  const [year, setYear] = useState(2027);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);

  // Add Habit modal state
  const [showNewHabit, setShowNewHabit] = useState(false);
  const [newHabitName, setNewHabitName] = useState("");
  const [newHabitIcon, setNewHabitIcon] = useState("📚");

  // Active level brush & Add Level form
  const [activeLevelId, setActiveLevelId] = useState<string | null>(null);
  const [newLevelLabel, setNewLevelLabel] = useState("");
  const [newLevelColor, setNewLevelColor] = useState(PRESET_COLORS[0]);
  const [hoveredCell, setHoveredCell] = useState<{ date: string; label?: string } | null>(null);

  useEffect(() => {
    loadData();
  }, [supabase]);

  async function loadData() {
    if (!supabase) return;
    setLoading(true);
    const { data: hData } = await supabase.from("habits").select("*").order("created_at", { ascending: true });
    const { data: lData } = await supabase.from("habit_logs").select("*");
    if (hData) setHabits((hData as Habit[]).map((h) => ({ ...h, icon: h.icon || "✨", levels: Array.isArray(h.levels) ? h.levels : [] })));
    if (lData) setLogs(lData as HabitLog[]);
    setLoading(false);
  }

  async function handleCreateHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !newHabitName.trim()) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const defaultLevels: HabitLevel[] = [
      { id: crypto.randomUUID(), label: "Light / 1h", color: "#60A5FA" },
      { id: crypto.randomUUID(), label: "Solid / 2h", color: "#34D399" },
      { id: crypto.randomUUID(), label: "Deep / 3h+", color: "#A78BFA" },
    ];

    const { data: inserted, error: insErr } = await supabase
      .from("habits")
      .insert({ user_id: userData.user.id, name: newHabitName.trim(), icon: newHabitIcon, levels: defaultLevels })
      .select()
      .single();
    if (insErr) {
      alert("Could not save habit: " + insErr.message);
      return;
    }

    if (inserted) {
      setHabits((prev) => [...prev, inserted as Habit]);
      setSelectedHabitId(inserted.id);
      setActiveLevelId(defaultLevels[0].id);
    }
    setNewHabitName("");
    setShowNewHabit(false);
  }

  async function handleDeleteHabit(id: string) {
    if (!supabase) return;
    await supabase.from("habits").delete().eq("id", id);
    setHabits((prev) => prev.filter((h) => h.id !== id));
    setLogs((prev) => prev.filter((l) => l.habit_id !== id));
    if (selectedHabitId === id) setSelectedHabitId(null);
  }

  async function handleAddLevel(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !selectedHabit || !newLevelLabel.trim()) return;
    const added: HabitLevel = { id: crypto.randomUUID(), label: newLevelLabel.trim(), color: newLevelColor };
    const updatedLevels = [...(selectedHabit.levels || []), added];

    await supabase.from("habits").update({ levels: updatedLevels }).eq("id", selectedHabit.id);
    setHabits((prev) => prev.map((h) => (h.id === selectedHabit.id ? { ...h, levels: updatedLevels } : h)));
    setActiveLevelId(added.id);
    setNewLevelLabel("");
    setNewLevelColor(PRESET_COLORS[(updatedLevels.length) % PRESET_COLORS.length]);
  }

  async function handleRemoveLevel(levelId: string) {
    if (!supabase || !selectedHabit) return;
    const updatedLevels = selectedHabit.levels.filter((lv) => lv.id !== levelId);
    await supabase.from("habits").update({ levels: updatedLevels }).eq("id", selectedHabit.id);
    setHabits((prev) => prev.map((h) => (h.id === selectedHabit.id ? { ...h, levels: updatedLevels } : h)));
    if (activeLevelId === levelId) setActiveLevelId(updatedLevels[0]?.id || null);
  }

  async function handleToggleDay(dateStr: string) {
    if (!supabase || !selectedHabit) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const existing = logs.find((l) => l.habit_id === selectedHabit.id && l.log_date === dateStr);
    const chosenLevelId = activeLevelId || selectedHabit.levels[0]?.id;
    if (!chosenLevelId) return;

    if (existing && existing.level_id === chosenLevelId) {
      setLogs((prev) => prev.filter((l) => !(l.habit_id === selectedHabit.id && l.log_date === dateStr)));
      const { error } = await supabase
        .from("habit_logs")
        .delete()
        .eq("habit_id", selectedHabit.id)
        .eq("log_date", dateStr);
      if (error) alert("Could not clear dot: " + error.message);
    } else {
      const tempId = existing?.id || crypto.randomUUID();
      setLogs((prev) => {
        const filtered = prev.filter((l) => !(l.habit_id === selectedHabit.id && l.log_date === dateStr));
        return [...filtered, { id: tempId, habit_id: selectedHabit.id, log_date: dateStr, level_id: chosenLevelId }];
      });
      const { data: saved, error } = await supabase
        .from("habit_logs")
        .upsert(
          { user_id: userData.user.id, habit_id: selectedHabit.id, log_date: dateStr, level_id: chosenLevelId },
          { onConflict: "habit_id,log_date" }
        )
        .select()
        .single();
      if (error) {
        alert("Could not save tracking dot: " + error.message);
        return;
      }
      if (saved) {
        setLogs((prev) =>
          prev.map((l) => (l.habit_id === selectedHabit.id && l.log_date === dateStr ? (saved as HabitLog) : l))
        );
      }
    }
  }

  const selectedHabit = habits.find((h) => h.id === selectedHabitId) || null;
  return (
    <div className="min-h-screen p-5 sm:p-8 text-white max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/75">Year in Pixels</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50 mt-1">Habit Tracker</h1>
          <p className="text-xs text-cyan-100/70 mt-1">Click any habit card to open its 12×31 yearly dot matrix and customize color levels.</p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="flex rounded-full bg-[#07262C]/80 border border-cyan-200/20 p-1 text-xs">
            {[2026, 2027].map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setYear(y)}
                className={`px-3 py-1 rounded-full transition cursor-pointer ${
                  year === y ? "bg-cyan-400/20 text-amber-50 border border-cyan-300/30" : "text-cyan-100/65 hover:text-white"
                }`} > {y} </button> ))} </div> <button type="button" onClick={() => setShowNewHabit((v) => !v)} className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-sky-50 text-[#183830] font-semibold text-xs font-medium shadow-lg transition cursor-pointer" > <Plus className="w-4 h-4" /> Add Habit </button> </div> </div> {showNewHabit && ( <form onSubmit={handleCreateHabit} className="rounded-2xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/25 p-5 shadow-2xl space-y-4"> <div className="flex items-center justify-between"> <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2"> <Sparkles className="w-4 h-4 text-cyan-300" /> Create New Habit </h2> <button type="button" onClick={() => setShowNewHabit(false)} className="text-cyan-200/60 hover: cursor-pointer"> <X className="w-4 h-4" /> </button> </div> <div className="flex flex-col sm:flex-row gap-3"> <div className="flex items-center gap-1.5 bg-white/5 border border-cyan-200/20 rounded-xl px-2.5 py-1.5"> {PRESET_ICONS.map((ic) => ( <button key={ic} type="button" onClick={() => setNewHabitIcon(ic)} className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition cursor-pointer ${
                    newHabitIcon === ic ? "bg-cyan-400/25 ring-1 ring-cyan-300" : "hover:bg-white/10"
                  }`} > {ic} </button> ))} </div> <input type="text" placeholder="Habit name (e.g., Study Hours, Sleep Quality, Gym, Reading)..." value={newHabitName} onChange={(e) => setNewHabitName(e.target.value)} required className="flex-1 rounded-xl bg-white/5 border border-cyan-200/20 px-3.5 py-2 text-xs placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300" /> <button type="submit" className="px-5 py-2 rounded-xl bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] shadow-lg cursor-pointer"> Create </button> </div> </form> )} <AnimatePresence mode="wait"> {!selectedHabit ? ( <motion.div key="habit-cards" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} > {loading ? ( <div className="rounded-2xl bg-[#07262C]/75 border border-cyan-200/20 p-10 text-center text-xs text-cyan-200/60">Loading your habits...</div> ) : habits.length === 0 ? ( <div className="rounded-2xl bg-[#07262C]/75 backdrop-blur-md border border-cyan-200/20 p-10 text-center space-y-2"> <Flame className="w-8 h-8 text-amber-300/70 mx-auto" /> <p className="text-sm font-medium text-amber-50">No habits tracked yet</p> <p className="text-xs text-cyan-100/65">Click &ldquo;Add Habit&rdquo; above to create your first 12×31 yearly dot tracker.</p> </div> ) : ( <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"> {habits.map((habit) => { const habitLogs = logs.filter((l) => l.habit_id === habit.id && l.log_date.startsWith(String(year))); return ( <div key={habit.id} onClick={() => { setSelectedHabitId(habit.id); setActiveLevelId(habit.levels[0]?.id || null); }} className="rounded-2xl bg-[#07262C]/80 hover:bg-[#09323A]/90 backdrop-blur-md border border-cyan-200/20 hover:border-cyan-300/45 p-5 shadow-xl transition cursor-pointer group space-y-4" > <div className="flex items-start justify-between"> <div className="flex items-center gap-3"> <span className="w-10 h-10 rounded-xl bg-white/5 border border-cyan-200/20 flex items-center justify-center text-xl"> {habit.icon} </span> <div> <h3 className="text-base font-semibold text-amber-50">{habit.name}</h3> <p className="text-xs text-cyan-200/70">{habitLogs.length} dots in {year}</p> </div> </div> <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteHabit(habit.id); }} className="p-1.5 text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer" > <Trash2 className="w-4 h-4" /> </button> </div> <div className="flex flex-wrap gap-1.5"> {habit.levels.map((lv) => ( <span key={lv.id} className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] text-cyan-100/85"> <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: lv.color }} /> {lv.label} </span> ))} </div> </div> ); })} </div> )} </motion.div> ) : ( <motion.div key={`matrix-${selectedHabit.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-3xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/25 p-5 sm:p-7 shadow-2xl space-y-6"
          >
            {/* Top Habit Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedHabitId(null)}
                  className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-cyan-200/20 text-cyan-100 transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-2xl">{selectedHabit.icon}</span>
                <div>
                  <h2 className="text-xl font-semibold text-amber-50">{selectedHabit.name}</h2>
                  <p className="text-xs text-cyan-200/75">
                    {logs.filter((l) => l.habit_id === selectedHabit.id && l.log_date.startsWith(String(year))).length} dots in {year}
                    {hoveredCell ? ` • ${hoveredCell.date}${hoveredCell.label ? ` (${hoveredCell.label})` : ""}` : ""}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-cyan-200/65">Pick an input level on the right, then click any day dot to paint or clear it.</p>
            </div>

            {/* Split: Left = 12x31 Matrix, Right = Custom Inputs & Colors */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* 12x31 Dot Grid */}
              <div className="lg:col-span-7 overflow-x-auto">
                <div className="inline-block min-w-[330px]">
                  {/* Month Headers J F M A M J J A S O N D */}
                  <div className="grid grid-cols-[26px_repeat(12,minmax(22px,1fr))] gap-1.5 mb-2 text-center text-[11px] font-semibold text-cyan-200/75">
                    <div />
                    {MONTHS.map((m, idx) => (
                      <div key={idx}>{m}</div>
                    ))}
                  </div>

                  {/* 31 Day Rows */}
                  <div className="space-y-1.5">
                    {Array.from({ length: 31 }, (_, dIdx) => {
                      const day = dIdx + 1;
                      return (
                        <div key={day} className="grid grid-cols-[26px_repeat(12,minmax(22px,1fr))] gap-1.5 items-center">
                          <span className="text-[10px] text-cyan-200/45 text-right pr-1 font-mono">{day}</span>
                          {MONTHS.map((_, mIdx) => {
                            if (!isValidDay(year, mIdx, day)) {
                              return <div key={mIdx} className="w-5 h-5" />;
                            }
                            const dateStr = toDateStr(year, mIdx, day);
                            const log = logs.find((l) => l.habit_id === selectedHabit.id && l.log_date === dateStr);
                            const level = log ? selectedHabit.levels.find((lv) => lv.id === log.level_id) : null;
                            const prettyDate = `${MONTH_NAMES[mIdx]} ${day}, ${year}`;

                            return (
                              <button
                                key={mIdx}
                                type="button"
                                onClick={() => handleToggleDay(dateStr)}
                                onMouseEnter={() => setHoveredCell({ date: prettyDate, label: level?.label })}
                                onMouseLeave={() => setHoveredCell(null)}
                                title={`${prettyDate}${level ? ` — ${level.label}` : ""}`}
                                style={{
                                  backgroundColor: level ? level.color : "rgba(255,255,255,0.08)",
                                  boxShadow: level ? `0 0 10px ${level.color}55` : "none",
                                }}
                                className="w-5 h-5 rounded-[6px] border border-white/10 hover:scale-125 hover:border-white/60 transition-transform duration-150 cursor-pointer"
                              />
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Panel: Custom Inputs & Color Customization */}
              <div className="lg:col-span-5 space-y-5 rounded-2xl bg-white/5 border border-cyan-200/15 p-5">
                <div>
                  <h3 className="text-xs uppercase tracking-wider text-cyan-200/80 font-semibold">Custom Inputs & Colors</h3>
                  <p className="text-[11px] text-cyan-100/60 mt-0.5">Select an input brush below, or add new tiers (e.g., 1h, 2h, 3h, 5h).</p>
                </div>

                {/* Active Input Levels List */}
                <div className="space-y-2">
                  {selectedHabit.levels.map((lv) => {
                    const isSelected = activeLevelId === lv.id;
                    return (
                      <div
                        key={lv.id}
                        onClick={() => setActiveLevelId(lv.id)}
                        className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border transition cursor-pointer ${
                          isSelected
                            ? "bg-white/15 border-amber-200/70 shadow-lg"
                            : "bg-white/5 border-white/10 hover:bg-white/10"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg shadow-inner border border-white/20 shrink-0" style={{ backgroundColor: lv.color }} />
                          <span className="text-xs font-medium text-amber-50">{lv.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isSelected && <Check className="w-3.5 h-3.5 text-amber-200" />}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveLevel(lv.id);
                            }}
                            title="Remove input"
                            className="p-1 text-cyan-200/40 hover:text-rose-300 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add New Input Level Form */}
                <form onSubmit={handleAddLevel} className="pt-3 border-t border-white/10 space-y-3">
                  <label className="block text-[11px] uppercase tracking-wider text-cyan-200/75 font-medium">Add Input Option</label>
                  <input
                    type="text"
                    placeholder="e.g., 1h, 2h, 3h, 5h..."
                    value={newLevelLabel}
                    onChange={(e) => setNewLevelLabel(e.target.value)}
                    className="w-full rounded-xl bg-black/25 border border-cyan-200/20 px-3 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setNewLevelColor(c)}
                          style={{ backgroundColor: c }}
                          className={`w-6 h-6 rounded-md transition cursor-pointer ${
                            newLevelColor === c ? "ring-2 ring-white scale-110" : "opacity-80 hover:opacity-100"
                          }`}
                        />
                      ))}
                      <label className="w-6 h-6 rounded-md bg-white/10 border border-white/20 flex items-center justify-center cursor-pointer hover:bg-white/20" title="Custom color">
                        <Palette className="w-3.5 h-3.5 text-cyan-100" />
                        <input
                          type="color"
                          value={newLevelColor}
                          onChange={(e) => setNewLevelColor(e.target.value)}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] shadow cursor-pointer shrink-0"
                    >
                      + Add
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
