"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import WeightTracker from "@/components/WeightTracker";
import { BarChart3, Calendar, Check, ChevronLeft, ChevronRight, Edit3, Flame, Plus, Trash2, Utensils } from "lucide-react";

type CalorieEntry = { id: string; log_date: string; meal_name: string; calories: number };

export default function GymPage() {
  const supabase = useSupabaseClient();
  const [selectedDate, setSelectedDate] = useState("");
  const [calorieGoal, setCalorieGoal] = useState<number>(2000);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState("2000");

  const [meals, setMeals] = useState<CalorieEntry[]>([]);
  const [weekLogs, setWeekLogs] = useState<{ log_date: string; calories: number }[]>([]);
  const [mealName, setMealName] = useState("");
  const [mealCalories, setMealCalories] = useState("");
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [weekStart, setWeekStart] = useState<number>(0);

  useEffect(() => {
    setSelectedDate((prev) => prev || new Date().toISOString().split("T")[0]);
    const saved = window.localStorage.getItem("planner2027_week_start");
    if (saved !== null) setWeekStart(Number(saved));
    const onWeekStart = (e: Event) => {
      const custom = e as CustomEvent<number>;
      if (typeof custom.detail === "number") setWeekStart(custom.detail);
    };
    window.addEventListener("weekstart:updated", onWeekStart);
    return () => window.removeEventListener("weekstart:updated", onWeekStart);
  }, []);

  useEffect(() => {
    if (!supabase || !selectedDate) return;
    loadCalorieData();
  }, [supabase, selectedDate, weekStart]);

  function getLast7Dates(anchorDateStr: string) {
    const dates: string[] = [];
    const base = new Date(anchorDateStr + "T00:00:00");
    const currentDow = base.getDay();
    const diff = (currentDow - weekStart + 7) % 7;
    const start = new Date(base);
    start.setDate(base.getDate() - diff);
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      dates.push(`${y}-${m}-${day}`);
    }
    return dates;
  }

  function shiftWeek(days: number) {
    if (!selectedDate) return;
    const d = new Date(selectedDate + "T00:00:00");
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split("T")[0]);
  }

  async function loadCalorieData() {
    if (!supabase || !selectedDate) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data: settings } = await supabase
      .from("user_settings")
      .select("daily_calorie_goal")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (settings?.daily_calorie_goal) {
      setCalorieGoal(settings.daily_calorie_goal);
      setGoalInput(String(settings.daily_calorie_goal));
    }

    const dates = getLast7Dates(selectedDate);
    const { data: rangeData } = await supabase
      .from("calorie_logs")
      .select("id, log_date, meal_name, calories")
      .gte("log_date", dates[0])
      .lte("log_date", dates[6])
      .order("created_at", { ascending: false });

    if (rangeData) {
      const all = rangeData as CalorieEntry[];
      setMeals(all.filter((m) => m.log_date === selectedDate));
      setWeekLogs(all.map((m) => ({ log_date: m.log_date, calories: m.calories })));
    }
  }

  async function handleSaveGoal(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Math.max(200, parseInt(goalInput, 10) || 2000);
    setCalorieGoal(parsed);
    setGoalInput(String(parsed));
    setEditingGoal(false);

    if (!supabase) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;
    await supabase.from("user_settings").upsert({ user_id: userData.user.id, daily_calorie_goal: parsed }, { onConflict: "user_id" });
  }

  async function handleAddMeal(e: React.FormEvent) {
    e.preventDefault();
    const kcal = parseInt(mealCalories, 10);
    if (!supabase || !mealName.trim() || isNaN(kcal) || kcal <= 0) return;

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data: inserted, error } = await supabase
      .from("calorie_logs")
      .insert({ user_id: userData.user.id, log_date: selectedDate, meal_name: mealName.trim(), calories: kcal })
      .select()
      .single();

    if (error) { alert("Could not save meal: " + error.message); return; }
    if (inserted) {
      const entry = inserted as CalorieEntry;
      setMeals((prev) => [entry, ...prev]);
      setWeekLogs((prev) => [...prev, { log_date: entry.log_date, calories: entry.calories }]);
    }
    setMealName("");
    setMealCalories("");
  }

  async function handleDeleteMeal(id: string) {
    if (!supabase) return;
    const target = meals.find((m) => m.id === id);
    setMeals((prev) => prev.filter((m) => m.id !== id));
    if (target) {
      setWeekLogs((prev) => {
        const idx = prev.findIndex((w) => w.log_date === target.log_date && w.calories === target.calories);
        if (idx === -1) return prev;
        const copy = [...prev];
        copy.splice(idx, 1);
        return copy;
      });
    }
    await supabase.from("calorie_logs").delete().eq("id", id);
  }

  const totalCalories = meals.reduce((sum, m) => sum + m.calories, 0);
  const isOver = totalCalories > calorieGoal;
  const pct = calorieGoal > 0 ? Math.min(1, totalCalories / calorieGoal) : 0;
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);
  const ringColor = isOver ? "#F87171" : pct >= 0.85 ? "#34D399" : "#22D3EE";

  const sevenDays = selectedDate
    ? getLast7Dates(selectedDate).map((dateStr) => {
        const total = weekLogs.filter((w) => w.log_date === dateStr).reduce((s, w) => s + w.calories, 0);
        const dObj = new Date(dateStr + "T00:00:00");
        return {
          dateStr,
          total,
          label: dObj.toLocaleDateString("en-US", { weekday: "short" }),
          shortDate: dObj.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        };
      })
    : [];
  const maxBarCal = Math.max(calorieGoal * 1.15, ...sevenDays.map((d) => d.total), 500);
  return (
    <div className="min-h-screen p-5 sm:p-8 text-white max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/75">Training & Nutrition</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50 mt-1">Health</h1>
          <p className="text-xs text-cyan-100/70 mt-1">Track your daily calorie intake ring, 7-day calorie history, and weight progress.</p>
        </div>

        <div className="flex items-center gap-2 bg-[#07262C]/80 border border-cyan-200/20 rounded-full px-3.5 py-1.5 backdrop-blur-md self-start sm:self-auto">
          <Calendar className="w-3.5 h-3.5 text-cyan-300" />
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="bg-transparent text-xs text-amber-50 focus:outline-none cursor-pointer" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-6 rounded-3xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/20 p-6 shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2">
              <Flame className={`w-4 h-4 ${isOver ? "text-rose-400" : "text-cyan-300"}`} />
              Daily Calorie Intake
            </h2>

            {!editingGoal ? (
              <button type="button" onClick={() => setEditingGoal(true)} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-cyan-200/20 text-[11px] text-cyan-100 transition cursor-pointer">
                <Edit3 className="w-3 h-3 text-cyan-300" />
                Goal: {calorieGoal.toLocaleString()} kcal
              </button>
            ) : (
              <form onSubmit={handleSaveGoal} className="flex items-center gap-1.5">
                <input type="number" min={200} max={10000} value={goalInput} onChange={(e) => setGoalInput(e.target.value)} className="w-24 rounded-lg bg-black/30 border border-cyan-300/40 px-2 py-1 text-xs text-white focus:outline-none" />
                <button type="submit" className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer">
                  <Check className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            <div className="relative w-52 h-52 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: "stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.35s ease", filter: `drop-shadow(0 0 12px ${ringColor}66)` }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span className={`text-3xl font-bold tracking-tight ${isOver ? "text-rose-400" : "text-amber-50"}`}>{totalCalories.toLocaleString()}</span>
                <span className="text-[11px] text-cyan-200/70 mt-0.5">of {calorieGoal.toLocaleString()} kcal</span>
                <span className={`mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-medium ${isOver ? "bg-rose-500/20 text-rose-300 border border-rose-400/30" : "bg-cyan-400/15 text-cyan-200 border border-cyan-300/20"}`}>
                  {isOver ? `Over by ${(totalCalories - calorieGoal).toLocaleString()} kcal` : `${(calorieGoal - totalCalories).toLocaleString()} kcal left`} </span> </div> </div> </div> <form onSubmit={handleAddMeal} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-white/10"> <input type="text" placeholder="Meal or snack (e.g., Chicken bowl)..." value={mealName} onChange={(e) => setMealName(e.target.value)} required className="sm:col-span-6 rounded-xl bg-white/5 border border-cyan-200/20 px-3 py-2 text-xs placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300" /> <input type="number" min={1} placeholder="kcal" value={mealCalories} onChange={(e) => setMealCalories(e.target.value)} required className="sm:col-span-3 rounded-xl bg-white/5 border border-cyan-200/20 px-3 py-2 text-xs placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300" /> <button type="submit" className="sm:col-span-3 flex items-center justify-center gap-1 rounded-xl bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] py-2 shadow-lg cursor-pointer transition"> <Plus className="w-3.5 h-3.5" /> Add </button> </form> <div className="space-y-2 max-h-48 overflow-y-auto pr-1"> {meals.length === 0 ? ( <p className="text-center text-xs text-cyan-200/50 py-2">No meals logged for this date yet.</p> ) : ( meals.map((m) => ( <div key={m.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 group"> <div className="flex items-center gap-2.5 min-w-0"> <Utensils className="w-3.5 h-3.5 text-cyan-300/80 shrink-0" /> <span className="text-xs font-medium text-amber-50 truncate">{m.meal_name}</span> </div> <div className="flex items-center gap-2.5 shrink-0"> <span className="text-xs font-semibold text-cyan-200">{m.calories} kcal</span> <button type="button" onClick={() => handleDeleteMeal(m.id)} className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer"> <Trash2 className="w-3.5 h-3.5" /> </button> </div> </div> )) )} </div> </section> <section className="lg:col-span-6 rounded-3xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/20 p-6 shadow-2xl flex flex-col justify-between space-y-5"> <div className="flex items-center justify-between border-b border-white/10 pb-3"> <div> <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2"> <BarChart3 className="w-4 h-4 text-cyan-300" /> 7-Day Calorie History </h2> <p className="text-[11px] text-cyan-200/65 mt-0.5"> {sevenDays.length === 7 ?`${sevenDays[0].shortDate} – ${sevenDays[6].shortDate}` : "Click any bar to inspect"}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftWeek(-7)}
                title="Previous week"
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 border border-cyan-200/20 text-cyan-100 transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => shiftWeek(7)}
                title="Next week"
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 border border-cyan-200/20 text-cyan-100 transition cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {hoveredBar !== null && sevenDays[hoveredBar] && (
              <span className="text-xs font-medium text-amber-200">{sevenDays[hoveredBar].shortDate}: {sevenDays[hoveredBar].total.toLocaleString()} kcal</span>
            )}
          </div>

          <div className="relative flex-1 min-h-[240px] flex flex-col justify-end pt-8 pb-2 px-2">
            <div className="grid grid-cols-7 gap-3 items-end h-52 relative z-10">
              <div style={{ bottom: `calc(${Math.min(92, (calorieGoal / maxBarCal) * 100)}% * 0.72 + 34px)` }} className="absolute inset-x-0 border-t border-dashed border-emerald-300/65 pointer-events-none flex justify-start z-20">
                <span className="text-[10px] text-emerald-300 -mt-4 bg-[#07262C]/95 px-1.5 rounded border border-emerald-400/20">Goal: {calorieGoal.toLocaleString()} kcal</span>
              </div>
              {sevenDays.map((d, idx) => {
                const heightPct = d.total > 0 ? Math.max(6, Math.min(100, (d.total / maxBarCal) * 100)) : 3;
                const over = d.total > calorieGoal;
                const isSelected = d.dateStr === selectedDate;
                return (
                  <button key={d.dateStr} type="button" onClick={() => setSelectedDate(d.dateStr)} onMouseEnter={() => setHoveredBar(idx)} onMouseLeave={() => setHoveredBar(null)} className="h-full flex flex-col items-center justify-end gap-2 group cursor-pointer">
                    <span className={`text-[10px] font-medium transition ${hoveredBar === idx || isSelected ? "text-amber-200" : "text-cyan-200/65"}`}>{d.total > 0 ? d.total : "0"}</span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[34px] rounded-t-xl transition-all duration-500 ${
                        d.total === 0
                          ? "bg-white/10"
                          : over
                            ? "bg-gradient-to-t from-rose-500/80 to-rose-400 shadow-[0_0_14px_rgba(248,113,113,0.4)]"
                            : "bg-gradient-to-t from-cyan-500/80 to-emerald-300 shadow-[0_0_14px_rgba(52,211,153,0.35)]"
                      } ${isSelected ? "ring-2 ring-amber-200 ring-offset-2 ring-offset-[#07262C]" : ""}`}
                    />
                    <div className="text-center leading-tight">
                      <p className={`text-[11px] font-medium ${isSelected ? "text-amber-200" : "text-cyan-100/85"}`}>{d.label}</p>
                      <p className="text-[9px] text-cyan-200/50">{d.shortDate}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-cyan-200/70 border-t border-white/10 pt-3">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" /> Within Goal</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-rose-400" /> Over Goal</span>
            </div>
            <span>7-Day Avg: <strong className="text-amber-50">{Math.round(sevenDays.reduce((s, d) => s + d.total, 0) / 7).toLocaleString()} kcal</strong></span>
          </div>
        </section>
      </div>

      <WeightTracker />
    </div>
  );
}
