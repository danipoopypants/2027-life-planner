"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Calendar, CheckCircle2, ChevronDown, Circle, Palette, Plus, Sparkles, Target, Trash2, X } from "lucide-react";

type Goal = {
  id: string;
  title: string;
  target_date: string | null;
  color: string;
  completed: boolean;
  created_at: string;
};

type GoalEntry = {
  id: string;
  goal_id: string;
  entry_date: string;
  note: string;
  created_at: string;
};

const GOAL_COLORS = ["#22D3EE", "#34D399", "#FBBF24", "#A78BFA", "#F472B6", "#FB923C"];

export default function GoalsPage() {
  const supabase = useSupabaseClient();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [entries, setEntries] = useState<GoalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayStr, setTodayStr] = useState("");

  // Add Goal composer
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [title, setTitle] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [color, setColor] = useState(GOAL_COLORS[0]);

  // Expanded goal & per-goal progress entry drafts
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [entryNotes, setEntryNotes] = useState<Record<string, string>>({});
  const [entryDates, setEntryDates] = useState<Record<string, string>>({});

  useEffect(() => {
    setTodayStr(new Date().toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    loadGoals();
  }, [supabase]);

  async function loadGoals() {
    if (!supabase) return;
    setLoading(true);
    const { data: gData } = await supabase.from("goals").select("*").order("created_at", { ascending: false });
    const { data: eData } = await supabase
      .from("goal_entries")
      .select("*")
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (gData) setGoals(gData as Goal[]);
    if (eData) setEntries(eData as GoalEntry[]);
    setLoading(false);
  }

  async function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !title.trim()) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data: inserted, error } = await supabase
      .from("goals")
      .insert({
        user_id: userData.user.id,
        title: title.trim(),
        target_date: targetDate || null,
        color,
        completed: false,
      })
      .select()
      .single();

    if (error) {
      alert("Could not save goal: " + error.message);
      return;
    }
    if (inserted) {
      const created = inserted as Goal;
      setGoals((prev) => [created, ...prev]);
      setColor(GOAL_COLORS[(goals.length + 1) % GOAL_COLORS.length]);
    }
    setTitle("");
    setTargetDate("");
    setShowAddGoal(false);
  }

  async function handleToggleComplete(goal: Goal) {
    if (!supabase) return;
    const next = !goal.completed;
    setGoals((prev) => prev.map((g) => (g.id === goal.id ? { ...g, completed: next } : g)));
    await supabase.from("goals").update({ completed: next }).eq("id", goal.id);
  }

  async function handleDeleteGoal(id: string) {
    if (!supabase) return;
    setGoals((prev) => prev.filter((g) => g.id !== id));
    setEntries((prev) => prev.filter((en) => en.goal_id !== id));
    if (expandedId === id) setExpandedId(null);
    await supabase.from("goals").delete().eq("id", id);
  }

  async function handleAddEntry(e: React.FormEvent, goalId: string) {
    e.preventDefault();
    const note = (entryNotes[goalId] || "").trim();
    const entryDate = entryDates[goalId] || todayStr;
    if (!supabase || !note || !entryDate) return;

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data: inserted, error } = await supabase
      .from("goal_entries")
      .insert({ user_id: userData.user.id, goal_id: goalId, entry_date: entryDate, note })
      .select()
      .single();

    if (error) {
      alert("Could not save progress entry: " + error.message);
      return;
    }
    if (inserted) {
      setEntries((prev) => [inserted as GoalEntry, ...prev]);
    }
    setEntryNotes((prev) => ({ ...prev, [goalId]: "" }));
  }

  async function handleDeleteEntry(id: string) {
    if (!supabase) return;
    setEntries((prev) => prev.filter((en) => en.id !== id));
    await supabase.from("goal_entries").delete().eq("id", id);
  }

  const formatDate = (d: string) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return (
    <div className="min-h-screen p-5 sm:p-8 text-white max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/75">Milestones & Action Log</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50 mt-1">2027 Goals</h1>
          <p className="text-xs text-cyan-100/70 mt-1">Click any goal to expand it and log the steps you&apos;ve been taking to achieve it.</p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddGoal((v) => !v)}
          className="self-start sm:self-auto flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-sky-50 text-[#183830] font-semibold text-xs font-medium shadow-lg transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Goal
        </button>
      </div>

      {showAddGoal && (
        <form onSubmit={handleCreateGoal} className="rounded-2xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/25 p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-300" />
              New Goal
            </h2>
            <button type="button" onClick={() => setShowAddGoal(false)} className="text-cyan-200/60 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <input
              type="text"
              placeholder="What do you want to achieve? (e.g., Run a 10K, Read 20 books, Reach 95% in Physics)..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="sm:col-span-6 rounded-xl bg-white/5 border border-cyan-200/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
            />
            <div className="sm:col-span-3">
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                title="Target date (optional)"
                className="w-full rounded-xl bg-white/5 border border-cyan-200/20 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-300"
              />
            </div>
            <div className="sm:col-span-3 flex items-center justify-between gap-2 bg-white/5 border border-cyan-200/20 rounded-xl px-2.5 py-1.5">
              <div className="flex items-center gap-1">
                {GOAL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-4 h-4 rounded-full transition cursor-pointer ${
                      color === c ? "ring-2 ring-white scale-110" : "opacity-75 hover:opacity-100"
                    }`} /> ))} <label title="Custom color" style={!GOAL_COLORS.includes(color) ? { backgroundColor: color } : undefined} className="w-4 h-4 rounded-full border border-white/30 flex items-center justify-center cursor-pointer bg-white/10" > <Palette className="w-2.5 h-2.5 " /> <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="sr-only" /> </label> </div> <button type="submit" className="px-3 py-1 rounded-lg bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] cursor-pointer"> Save </button> </div> </div> </form> )} {loading ? ( <div className="rounded-2xl bg-[#07262C]/75 border border-cyan-200/20 p-10 text-center text-xs text-cyan-200/60"> Loading your goals... </div> ) : goals.length === 0 ? ( <div className="rounded-3xl bg-[#07262C]/75 backdrop-blur-md border border-cyan-200/20 p-12 text-center space-y-2"> <Target className="w-8 h-8 text-amber-300/70 mx-auto" /> <p className="text-sm font-medium text-amber-50">No goals added yet</p> <p className="text-xs text-cyan-100/65">Click &ldquo;Add Goal&rdquo; above to set a goal, target date, and track your action entries.</p> </div> ) : ( <div className="space-y-4"> {goals.map((goal) => { const isExpanded = expandedId === goal.id; const goalEntries = entries.filter((en) => en.goal_id === goal.id); return ( <article key={goal.id} className="rounded-3xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/20 shadow-2xl overflow-hidden transition" > {/* Goal Header Row (Click to Expand) */} <div onClick={() => setExpandedId(isExpanded ? null : goal.id)} className="flex items-center justify-between gap-4 p-5 cursor-pointer hover:bg-white/[0.03] transition group" > <div className="flex items-center gap-3.5 min-w-0"> <button type="button" onClick={(e) => { e.stopPropagation(); handleToggleComplete(goal); }} title={goal.completed ? "Mark as in progress" : "Mark as achieved"} className="shrink-0 cursor-pointer transition hover:scale-110" style={{ color: goal.completed ? "#34D399" : goal.color }} > {goal.completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />} </button> <div className="min-w-0"> <h3 className={`text-base font-semibold truncate ${goal.completed ? "line-through text-cyan-100/50" : "text-amber-50"}`}>
                        {goal.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2.5 mt-1 text-[11px] text-cyan-200/75">
                        {goal.target_date && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-cyan-300" />
                            Target: {formatDate(goal.target_date)}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px]">
                          {goalEntries.length} {goalEntries.length === 1 ? "entry" : "entries"} logged
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleComplete(goal);
                      }}
                      title={goal.completed ? "Undo completion" : "Mark goal as achieved"}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                        goal.completed
                          ? "bg-emerald-400/20 text-emerald-200 border-emerald-300/40"
                          : "bg-white/5 hover:bg-emerald-400/15 text-cyan-100/80 hover:text-emerald-200 border-white/15 hover:border-emerald-300/35"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{goal.completed ? "Achieved" : "Complete"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteGoal(goal.id);
                      }}
                      title="Delete goal"
                      className="p-1.5 rounded-lg text-cyan-200/35 hover:text-rose-300 hover:bg-white/5 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <ChevronDown
                      className={`w-4 h-4 text-cyan-200/70 transition-transform duration-300 ${isExpanded ? "rotate-180 text-amber-200" : ""}`}
                    />
                  </div>
                </div>

                {/* Expanded Action Log & Entries */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 pt-3 border-t border-white/10 bg-black/15 space-y-4">
                        <form onSubmit={(e) => handleAddEntry(e, goal.id)} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <input
                            type="date"
                            value={entryDates[goal.id] || todayStr}
                            onChange={(e) => setEntryDates((prev) => ({ ...prev, [goal.id]: e.target.value }))}
                            required
                            className="sm:col-span-3 rounded-xl bg-white/5 border border-cyan-200/20 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-300"
                          />
                          <input
                            type="text"
                            placeholder="What did you do today toward this goal?"
                            value={entryNotes[goal.id] || ""}
                            onChange={(e) => setEntryNotes((prev) => ({ ...prev, [goal.id]: e.target.value }))}
                            required
                            className="sm:col-span-7 rounded-xl bg-white/5 border border-cyan-200/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
                          />
                          <button
                            type="submit"
                            className="sm:col-span-2 flex items-center justify-center gap-1 rounded-xl bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] py-2 shadow cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Log
                          </button>
                        </form>

                        {goalEntries.length === 0 ? (
                          <p className="text-xs text-cyan-200/55 text-center py-3">
                            No progress entries yet. Log your first step above!
                          </p>
                        ) : (
                          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                            {goalEntries.map((en) => (
                              <div
                                key={en.id}
                                className="flex items-start justify-between gap-3 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 group/entry"
                              >
                                <div className="min-w-0">
                                  <p className="text-[10px] font-medium text-cyan-300/85">{formatDate(en.entry_date)}</p>
                                  <p className="text-xs text-cyan-50/95 mt-0.5 leading-relaxed">{en.note}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEntry(en.id)}
                                  className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover/entry:opacity-100 transition cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
