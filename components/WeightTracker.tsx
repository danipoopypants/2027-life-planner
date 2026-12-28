"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Check, Edit3, Plus, Scale, Target, Trash2, TrendingDown } from "lucide-react";

type WeightLog = { id: string; log_date: string; weight: number };

export default function WeightTracker() {
  const supabase = useSupabaseClient();
  const [unit, setUnit] = useState<"kg" | "lbs">("kg");
  const [startWeight, setStartWeight] = useState<number | null>(null);
  const [goalWeight, setGoalWeight] = useState<number | null>(null);
  const [heightCm, setHeightCm] = useState<number | null>(null);

  const [editingStats, setEditingStats] = useState(false);
  const [startInput, setStartInput] = useState("");
  const [goalInput, setGoalInput] = useState("");
  const [heightInput, setHeightInput] = useState("");

  const [logs, setLogs] = useState<WeightLog[]>([]);
  const [logDate, setLogDate] = useState("");
  const [weightInput, setWeightInput] = useState("");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    setLogDate(new Date().toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    loadWeightData();
  }, [supabase]);

  async function loadWeightData() {
    if (!supabase) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data: settings } = await supabase
      .from("user_settings")
      .select("start_weight, goal_weight, height_cm, weight_unit")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (settings) {
      if (settings.weight_unit === "lbs" || settings.weight_unit === "kg") setUnit(settings.weight_unit);
      if (settings.start_weight != null) { setStartWeight(Number(settings.start_weight)); setStartInput(String(settings.start_weight)); }
      if (settings.goal_weight != null) { setGoalWeight(Number(settings.goal_weight)); setGoalInput(String(settings.goal_weight)); }
      if (settings.height_cm != null) { setHeightCm(Number(settings.height_cm)); setHeightInput(String(settings.height_cm)); }
    }

    const { data: wLogs } = await supabase
      .from("weight_logs")
      .select("id, log_date, weight")
      .order("log_date", { ascending: true })
      .order("created_at", { ascending: true });

    if (wLogs) setLogs(wLogs.map((r) => ({ id: r.id, log_date: r.log_date, weight: Number(r.weight) })));
  }

  async function handleSaveStats(e: React.FormEvent) {
    e.preventDefault();
    const sVal = startInput ? parseFloat(startInput) : null;
    const gVal = goalInput ? parseFloat(goalInput) : null;
    const hVal = heightInput ? parseFloat(heightInput) : null;
    setStartWeight(sVal);
    setGoalWeight(gVal);
    setHeightCm(hVal);
    setEditingStats(false);

    if (!supabase) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;
    await supabase.from("user_settings").upsert(
      { user_id: userData.user.id, start_weight: sVal, goal_weight: gVal, height_cm: hVal, weight_unit: unit },
      { onConflict: "user_id" }
    );
  }

  async function handleToggleUnit(nextUnit: "kg" | "lbs") {
    setUnit(nextUnit);
    if (!supabase) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;
    await supabase.from("user_settings").upsert({ user_id: userData.user.id, weight_unit: nextUnit }, { onConflict: "user_id" });
  }

  async function handleAddWeight(e: React.FormEvent) {
    e.preventDefault();
    const wVal = parseFloat(weightInput);
    if (!supabase || !logDate || isNaN(wVal) || wVal <= 0) return;

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data: inserted, error } = await supabase
      .from("weight_logs")
      .insert({ user_id: userData.user.id, log_date: logDate, weight: wVal })
      .select("id, log_date, weight")
      .single();

    if (error) { alert("Could not save weight log: " + error.message); return; }
    if (inserted) {
      setLogs((prev) =>
        [...prev, { id: inserted.id, log_date: inserted.log_date, weight: Number(inserted.weight) }].sort((a, b) =>
          a.log_date.localeCompare(b.log_date)
        )
      );
      if (startWeight == null) {
        setStartWeight(wVal);
        setStartInput(String(wVal));
        await supabase.from("user_settings").upsert({ user_id: userData.user.id, start_weight: wVal }, { onConflict: "user_id" });
      }
    }
    setWeightInput("");
  }

  async function handleDeleteWeight(id: string) {
    if (!supabase) return;
    setLogs((prev) => prev.filter((item) => item.id !== id));
    await supabase.from("weight_logs").delete().eq("id", id);
  }

  const latestWeight = logs.length > 0 ? logs[logs.length - 1].weight : startWeight;
  const deltaFromStart = latestWeight != null && startWeight != null ? +(latestWeight - startWeight).toFixed(1) : null;
  const remainingToGoal = latestWeight != null && goalWeight != null ? +(latestWeight - goalWeight).toFixed(1) : null;

  const W = 560, H = 200, PAD_X = 36, PAD_Y = 24;
  const allValues = [...logs.map((l) => l.weight), ...(goalWeight != null ? [goalWeight] : []), ...(startWeight != null ? [startWeight] : [])];
  const minVal = allValues.length ? Math.min(...allValues) - 2 : 50;
  const maxVal = allValues.length ? Math.max(...allValues) + 2 : 80;
  const span = Math.max(1, maxVal - minVal);
  const getX = (idx: number) => (logs.length <= 1 ? W / 2 : PAD_X + (idx / (logs.length - 1)) * (W - PAD_X * 2));
  const getY = (val: number) => H - PAD_Y - ((val - minVal) / span) * (H - PAD_Y * 2);
  const points = logs.map((l, idx) => ({ x: getX(idx), y: getY(l.weight), ...l }));
  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = points.length > 1 ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${H - PAD_Y} L ${points[0].x.toFixed(1)} ${H - PAD_Y} Z` : "";
  return (
    <section className="rounded-3xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/20 p-6 shadow-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2">
            <Scale className="w-4 h-4 text-cyan-300" />
            Weight Log & Progress
          </h2>
          <p className="text-[11px] text-cyan-200/65 mt-0.5">Track your body metrics and visualize your progress curve.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full bg-white/5 border border-cyan-200/20 p-0.5 text-[11px]">
            {(["kg", "lbs"] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => handleToggleUnit(u)}
                className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                  unit === u ? "bg-cyan-400/25 text-amber-50 font-medium" : "text-cyan-200/60 hover:text-white"
                }`} > {u} </button> ))} </div> <button type="button" onClick={() => setEditingStats((v) => !v)} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-cyan-200/20 text-[11px] text-cyan-100 transition cursor-pointer" > <Edit3 className="w-3 h-3 text-cyan-300" /> {editingStats ? "Close Stats" : "Edit Body Stats"} </button> </div> </div> {editingStats && ( <form onSubmit={handleSaveStats} className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-2xl bg-white/5 border border-cyan-200/20 p-4"> <div> <label className="block text-[10px] uppercase tracking-wider text-cyan-200/70 mb-1">Starting Weight ({unit})</label> <input type="number" step="0.1" placeholder="e.g., 68.0" value={startInput} onChange={(e) => setStartInput(e.target.value)} className="w-full rounded-xl bg-black/25 border border-cyan-200/20 px-3 py-1.5 text-xs focus:outline-none focus:border-cyan-300" /> </div> <div> <label className="block text-[10px] uppercase tracking-wider text-cyan-200/70 mb-1">Height (cm)</label> <input type="number" step="0.5" placeholder="e.g., 165" value={heightInput} onChange={(e) => setHeightInput(e.target.value)} className="w-full rounded-xl bg-black/25 border border-cyan-200/20 px-3 py-1.5 text-xs focus:outline-none focus:border-cyan-300" /> </div> <div> <label className="block text-[10px] uppercase tracking-wider text-cyan-200/70 mb-1">Goal Weight ({unit})</label> <input type="number" step="0.1" placeholder="e.g., 60.0" value={goalInput} onChange={(e) => setGoalInput(e.target.value)} className="w-full rounded-xl bg-black/25 border border-cyan-200/20 px-3 py-1.5 text-xs focus:outline-none focus:border-cyan-300" /> </div> <div className="flex items-end"> <button type="submit" className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] py-2 shadow cursor-pointer"> <Check className="w-3.5 h-3.5" /> Save Stats </button> </div> </form> )} <div className="grid grid-cols-2 sm:grid-cols-4 gap-3"> <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5"> <p className="text-[10px] uppercase tracking-wider text-cyan-200/65">Starting Weight</p> <p className="text-lg font-semibold text-amber-50 mt-0.5">{startWeight != null ?`${startWeight} ${unit}` : "—"}</p>
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-cyan-200/65">Current Weight</p>
          <p className="text-lg font-semibold text-cyan-300 mt-0.5">{latestWeight != null ? `${latestWeight} ${unit}` : "—"}</p>
          {deltaFromStart != null && <p className="text-[10px] text-cyan-200/70 mt-0.5">{deltaFromStart > 0 ? `+${deltaFromStart}` : deltaFromStart} {unit} from start</p>}
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-cyan-200/65">Goal Weight</p>
          <p className="text-lg font-semibold text-emerald-300 mt-0.5">{goalWeight != null ? `${goalWeight} ${unit}` : "—"}</p>
          {remainingToGoal != null && <p className="text-[10px] text-cyan-200/70 mt-0.5">{Math.abs(remainingToGoal)} {unit} {remainingToGoal > 0 ? "to go" : "past goal"}</p>}
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-cyan-200/65">Height</p>
          <p className="text-lg font-semibold text-amber-50 mt-0.5">{heightCm != null ? `${heightCm} cm` : "—"}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl bg-black/20 border border-cyan-200/15 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-cyan-100 flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-cyan-300" />
              Weight Trend
            </span>
            {hoveredIdx != null && points[hoveredIdx] && (
              <span className="text-[11px] text-amber-200 font-medium">{points[hoveredIdx].log_date}: {points[hoveredIdx].weight} {unit}</span>
            )}
          </div>

          {points.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center px-4 space-y-1">
              <Target className="w-6 h-6 text-cyan-300/40" />
              <p className="text-xs text-amber-50 font-medium">Log your first weigh-in on the right</p>
              <p className="text-[11px] text-cyan-200/60">Your progress line chart and goal line will appear here.</p>
            </div>
          ) : (
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48 overflow-visible">
              <defs>
                <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {goalWeight != null && (
                <g>
                  <line x1={PAD_X} x2={W - PAD_X} y1={getY(goalWeight)} y2={getY(goalWeight)} stroke="#34D399" strokeWidth="1.5" strokeDasharray="5 5" />
                  <text x={W - PAD_X} y={getY(goalWeight) - 6} textAnchor="end" fill="#6EE7B7" fontSize="10">Goal: {goalWeight} {unit}</text>
                </g>
              )}
              {areaPath && <path d={areaPath} fill="url(#weightAreaGrad)" />}
              {points.length > 1 && <path d={linePath} fill="none" stroke="#22D3EE" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
              {points.map((p, idx) => (
                <g key={p.id} onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(null)} className="cursor-pointer">
                  <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={hoveredIdx === idx ? 6 : 4.5} fill="#FBBF24" stroke="#07262C" strokeWidth="2" />
                  {(idx === 0 || idx === points.length - 1 || hoveredIdx === idx) && (
                    <text x={p.x} y={p.y - 10} textAnchor="middle" fill="#FEF3C7" fontSize="10" fontWeight="600">{p.weight}</text>
                  )}
                </g>
              ))}
            </svg>
          )}
        </div>

        <div className="lg:col-span-5 space-y-3">
          <form onSubmit={handleAddWeight} className="grid grid-cols-12 gap-2">
            <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} required className="col-span-5 rounded-xl bg-white/5 border border-cyan-200/20 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-300" />
            <input type="number" step="0.1" min={1} placeholder={`Weight (${unit})`} value={weightInput} onChange={(e) => setWeightInput(e.target.value)} required className="col-span-4 rounded-xl bg-white/5 border border-cyan-200/20 px-2.5 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300" />
            <button type="submit" className="col-span-3 flex items-center justify-center gap-1 rounded-xl bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] py-2 shadow cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              Log
            </button>
          </form>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {[...logs].reverse().map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs group">
                <span className="text-cyan-200/75">{item.log_date}</span>
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-amber-50">{item.weight} {unit}</span>
                  <button type="button" onClick={() => handleDeleteWeight(item.id)} className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
