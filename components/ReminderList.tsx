"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Bell, CheckCircle2, Circle, Clock, Plus, Trash2 } from "lucide-react";

interface ReminderTask {
  id: string;
  title: string;
  completed: boolean;
  remind_at: string | null;
  reminder_sent?: boolean;
}

export default function ReminderList() {
  const supabase = useSupabaseClient();
  const [tasks, setTasks] = useState<ReminderTask[]>([]);
  const [title, setTitle] = useState("");
  const [remindDate, setRemindDate] = useState("");
  const [remindTime, setRemindTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("id, title, completed, remind_at, reminder_sent")
        .order("created_at", { ascending: false })
        .limit(12);
      if (active && !error && data) setTasks(data);
    })();
    return () => {
      active = false;
    };
  }, [supabase]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !title.trim() || saving) return;
    setSaving(true);
    setErrorMsg(null);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");

      let remindAtIso: string | null = null;
      if (remindDate) {
        const timePart = remindTime || "09:00";
        remindAtIso = new Date(`${remindDate}T${timePart}:00`).toISOString(); } const { data, error } = await supabase .from("tasks") .insert({ title: title.trim(), user_id: user.id, user_email: user.email, due_date: remindDate || null, remind_at: remindAtIso, reminder_sent: false, }) .select("id, title, completed, remind_at, reminder_sent") .single(); if (error) throw error; if (data) setTasks((prev) => [data, ...prev]); setTitle(""); setRemindDate(""); setRemindTime(""); } catch (err) { setErrorMsg((err as Error)?.message || "Could not add reminder"); } finally { setSaving(false); } }; const toggleTask = async (task: ReminderTask) => { if (!supabase) return; const next = !task.completed; setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completed: next } : t))); await supabase.from("tasks").update({ completed: next }).eq("id", task.id); }; const deleteTask = async (id: string) => { if (!supabase) return; setTasks((prev) => prev.filter((t) => t.id !== id)); await supabase.from("tasks").delete().eq("id", id); }; return ( <div className="bg-[#07262C]/70 backdrop-blur-md border border-cyan-200/20 rounded-3xl p-4 shadow-xl flex flex-col justify-between"> <div> <div className="flex items-center justify-between mb-3"> <div className="flex items-center gap-2"> <Bell className="w-4 h-4 " /> <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-50"> Reminders </h3> </div> <span className="text-[10px] text-cyan-200/60">Email alerts on</span> </div> <form onSubmit={handleAdd} className="space-y-2 mb-3"> <div className="flex gap-1.5"> <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a reminder..." className="flex-1 min-w-0 bg-white/10 border border-cyan-200/20 rounded-xl px-2.5 py-1.5 text-xs placeholder:text-cyan-200/45 focus:outline-none focus:border-cyan-300" /> <button type="submit" disabled={saving} className="px-2.5 py-1.5 rounded-xl bg-white text-[#183830] font-semibold hover:bg-sky-50 disabled:opacity-50 flex items-center justify-center transition cursor-pointer" aria-label="Add reminder" > <Plus className="w-4 h-4" /> </button> </div> <div className="grid grid-cols-2 gap-1.5"> <input type="date" value={remindDate} onChange={(e) => setRemindDate(e.target.value)} className="bg-white/10 border border-cyan-200/20 rounded-xl px-2 py-1 text-[11px] text-cyan-100 focus:outline-none [color-scheme:dark]" /> <input type="time" value={remindTime} onChange={(e) => setRemindTime(e.target.value)} className="bg-white/10 border border-cyan-200/20 rounded-xl px-2 py-1 text-[11px] text-cyan-100 focus:outline-none [color-scheme:dark]" /> </div> </form> {errorMsg && <p className="text-[11px] text-rose-300 mb-2">{errorMsg}</p>} <ul className="space-y-2 max-h-44 overflow-y-auto pr-1"> {tasks.length === 0 && ( <li className="text-xs text-cyan-200/50">No reminders yet—add one above!</li> )} {tasks.map((task) => ( <li key={task.id} className="flex items-start justify-between gap-2 p-2 rounded-xl bg-white/5 border border-cyan-200/10 group" > <button type="button" onClick={() => toggleTask(task)} className="flex items-start gap-2 text-left flex-1 min-w-0 cursor-pointer" > {task.completed ? ( <CheckCircle2 className="w-4 h-4 text-[#8FB359] shrink-0 mt-0.5" /> ) : ( <Circle className="w-4 h-4 text-cyan-200/50 group-hover:text-cyan-200 shrink-0 mt-0.5" /> )} <div className="min-w-0"> <p className={`text-xs truncate ${
                      task.completed ? "line-through text-cyan-200/40" : "text-cyan-50"
                    }`}
                  >
                    {task.title}
                  </p>
                  {task.remind_at && (
                    <p className="flex items-center gap-1 text-[10px] text-amber-200/75 mt-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(task.remind_at).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                      {task.reminder_sent ? " • Emailed" : ""}
                    </p>
                  )}
                </div>
              </button>

              <button
                type="button"
                onClick={() => deleteTask(task.id)}
                className="text-cyan-200/35 hover:text-rose-300 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                aria-label="Delete reminder"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
