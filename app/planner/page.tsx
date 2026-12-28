"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { BookMarked, Calendar, Check, CheckCircle2, Circle, Clock, Edit3, Palette, Plus, Sparkles, Trash2, X } from "lucide-react";

type PlannerSubject = {
  id: string;
  name: string;
  color: string;
  created_at: string;
};

type PlannerTask = {
  id: string;
  subject_id: string;
  title: string;
  due_date: string;
  notes: string;
  completed: boolean;
  created_at: string;
};

const SUBJECT_COLORS = ["#22D3EE", "#A78BFA", "#F472B6", "#34D399", "#FBBF24", "#FB923C", "#60A5FA", "#F87171"];

function getDueBadge(dueDateStr: string) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(dueDateStr + "T00:00:00");
  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const formatted = due.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  if (diffDays < 0) return { text: "Overdue (" + formatted + ")", cls: "bg-rose-500/20 text-rose-200 border-rose-400/30" };
  if (diffDays === 0) return { text: "Due Today", cls: "bg-amber-400/25 text-amber-100 border-amber-300/40" };
  if (diffDays === 1) return { text: "Tomorrow", cls: "bg-orange-400/20 text-orange-100 border-orange-300/35" };
  if (diffDays <= 7) return { text: "In " + diffDays + "d (" + formatted + ")", cls: "bg-cyan-400/15 text-cyan-100 border-cyan-300/25" };
  return { text: formatted, cls: "bg-white/10 text-cyan-100/75 border-white/15" };
}

export default function PlannerPage() {
  const supabase = useSupabaseClient();
  const [subjects, setSubjects] = useState<PlannerSubject[]>([]);
  const [tasks, setTasks] = useState<PlannerTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [defaultDate, setDefaultDate] = useState("");

  const [showAddSubject, setShowAddSubject] = useState(false);
  const [subjectName, setSubjectName] = useState("");
  const [subjectColor, setSubjectColor] = useState(SUBJECT_COLORS[0]);

  const [taskTitles, setTaskTitles] = useState<Record<string, string>>({});
  const [taskDates, setTaskDates] = useState<Record<string, string>>({});
  const [taskNotes, setTaskNotes] = useState<Record<string, string>>({});
  const [showCompleted, setShowCompleted] = useState(false);

  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editSubjectName, setEditSubjectName] = useState("");
  const [editSubjectColor, setEditSubjectColor] = useState(SUBJECT_COLORS[0]);

  useEffect(() => {
    setDefaultDate(new Date().toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    loadPlanner();
  }, [supabase]);
  async function loadPlanner() {
    if (!supabase) return;
    setLoading(true);
    const { data: sData } = await supabase.from("planner_subjects").select("*").order("created_at", { ascending: true });
    const { data: tData } = await supabase.from("planner_tasks").select("*").order("due_date", { ascending: true });
    if (sData) setSubjects(sData as PlannerSubject[]);
    if (tData) setTasks(tData as PlannerTask[]);
    setLoading(false);
  }

  async function handleCreateSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !subjectName.trim()) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data: inserted, error } = await supabase
      .from("planner_subjects")
      .insert({ user_id: userData.user.id, name: subjectName.trim(), color: subjectColor })
      .select()
      .single();

    if (error) {
      alert("Could not save subject: " + error.message);
      return;
    }
    if (inserted) {
      setSubjects((prev) => [...prev, inserted as PlannerSubject]);
      setSubjectColor(SUBJECT_COLORS[(subjects.length + 1) % SUBJECT_COLORS.length]);
    }
    setSubjectName("");
    setShowAddSubject(false);
  }

  async function handleDeleteSubject(id: string) {
    if (!supabase) return;
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    setTasks((prev) => prev.filter((t) => t.subject_id !== id));
    if (editingSubjectId === id) setEditingSubjectId(null);
    await supabase.from("planner_subjects").delete().eq("id", id);
  }

  function startEditSubject(subj: PlannerSubject) {
    setEditingSubjectId(subj.id);
    setEditSubjectName(subj.name);
    setEditSubjectColor(subj.color);
  }

  async function handleSaveSubjectEdit(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (!supabase || !editSubjectName.trim()) return;
    const trimmed = editSubjectName.trim();
    setSubjects((prev) => prev.map((sub) => (sub.id === id ? { ...sub, name: trimmed, color: editSubjectColor } : sub)));
    setEditingSubjectId(null);
    await supabase.from("planner_subjects").update({ name: trimmed, color: editSubjectColor }).eq("id", id);
  }

  async function handleAddTask(e: React.FormEvent, subjectId: string) {
    e.preventDefault();
    const title = (taskTitles[subjectId] || "").trim();
    const dueDate = taskDates[subjectId] || defaultDate;
    const notes = (taskNotes[subjectId] || "").trim();
    if (!supabase || !title || !dueDate) return;

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data: inserted, error } = await supabase
      .from("planner_tasks")
      .insert({ user_id: userData.user.id, subject_id: subjectId, title, due_date: dueDate, notes, completed: false })
      .select()
      .single();

    if (error) {
      alert("Could not save homework/deadline: " + error.message);
      return;
    }
    if (inserted) {
      setTasks((prev) => [...prev, inserted as PlannerTask].sort((a, b) => a.due_date.localeCompare(b.due_date)));
    }
    setTaskTitles((prev) => ({ ...prev, [subjectId]: "" }));
    setTaskNotes((prev) => ({ ...prev, [subjectId]: "" }));
  }

  async function handleToggleTask(task: PlannerTask) {
    if (!supabase) return;
    const next = !task.completed;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completed: next } : t)));
    await supabase.from("planner_tasks").update({ completed: next }).eq("id", task.id);
  }

  async function handleDeleteTask(id: string) {
    if (!supabase) return;
    setTasks((prev) => prev.filter((t) => t.id !== id));
    await supabase.from("planner_tasks").delete().eq("id", id);
  }

  const upcomingPending = tasks.filter((t) => !t.completed).sort((a, b) => a.due_date.localeCompare(b.due_date));
  return (
    <div className="min-h-screen p-5 sm:p-8 text-white max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/75">Academic &amp; Deadlines</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50 mt-1">Planner</h1>
          <p className="text-xs text-cyan-100/70 mt-1">Organize your subjects and stay ahead of every homework assignment and exam deadline.</p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowCompleted((v) => !v)}
            className="px-3.5 py-2 rounded-full bg-[#07262C]/80 hover:bg-white/10 border border-cyan-200/20 text-xs text-cyan-100 transition cursor-pointer"
          >
            {showCompleted ? "Hide Completed" : "Show Completed"}
          </button>
          <button
            type="button"
            onClick={() => setShowAddSubject((v) => !v)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-sky-50 text-[#183830] text-xs font-semibold shadow-lg transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Subject
          </button>
        </div>
      </div>

      {showAddSubject && (
        <form onSubmit={handleCreateSubject} className="rounded-2xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/25 p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-300" />
              New Subject
            </h2>
            <button type="button" onClick={() => setShowAddSubject(false)} className="text-cyan-200/60 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <input
              type="text"
              placeholder="Subject name (e.g., Calculus II, Organic Chemistry, History)..."
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              required
              className="flex-1 rounded-xl bg-white/5 border border-cyan-200/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
            />
            <div className="flex items-center gap-1.5 bg-white/5 border border-cyan-200/20 rounded-xl px-3 py-1.5">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSubjectColor(c)}
                  style={{ backgroundColor: c }}
                  className={subjectColor === c ? "w-5 h-5 rounded-full transition cursor-pointer ring-2 ring-white scale-110" : "w-5 h-5 rounded-full transition cursor-pointer opacity-75 hover:opacity-100"}
                />
              ))}
              <label
                title="Pick custom color"
                style={!SUBJECT_COLORS.includes(subjectColor) ? { backgroundColor: subjectColor } : undefined}
                className={!SUBJECT_COLORS.includes(subjectColor) ? "w-5 h-5 rounded-full border border-white/30 flex items-center justify-center cursor-pointer transition hover:scale-110 ring-2 ring-white scale-110" : "w-5 h-5 rounded-full border border-white/30 flex items-center justify-center cursor-pointer transition hover:scale-110 bg-white/10 hover:bg-white/20"}
              >
                <Palette className="w-3 h-3 text-white drop-shadow" />
                <input type="color" value={subjectColor} onChange={(e) => setSubjectColor(e.target.value)} className="sr-only" />
              </label>
            </div>
            <button type="submit" className="px-5 py-2 rounded-xl bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] shadow cursor-pointer">
              Create Subject
            </button>
          </div>
        </form>
      )}

      {upcomingPending.length > 0 && (
        <section className="rounded-3xl bg-[#07262C]/80 backdrop-blur-md border border-cyan-200/20 p-5 shadow-xl space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-200 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-300" />
            Next Up ({upcomingPending.length} Pending)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {upcomingPending.slice(0, 6).map((task) => {
              const subj = subjects.find((s) => s.id === task.subject_id);
              const badge = getDueBadge(task.due_date);
              return (
                <div key={"up-" + task.id} className="flex items-center justify-between gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button type="button" onClick={() => handleToggleTask(task)} className="text-cyan-200/60 hover:text-emerald-300 shrink-0 cursor-pointer">
                      <Circle className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-amber-50 truncate">{task.title}</p>
                      {subj && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-cyan-200/75 mt-0.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: subj.color }} />
                          {subj.name}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className={"px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 " + badge.cls}>{badge.text}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {loading ? (
        <div className="rounded-2xl bg-[#07262C]/75 border border-cyan-200/20 p-10 text-center text-xs text-cyan-200/60">Loading your planner...</div>
      ) : subjects.length === 0 ? (
        <div className="rounded-3xl bg-[#07262C]/75 backdrop-blur-md border border-cyan-200/20 p-12 text-center space-y-2">
          <BookMarked className="w-8 h-8 text-cyan-300/60 mx-auto" />
          <p className="text-sm font-medium text-amber-50">No subjects added yet</p>
          <p className="text-xs text-cyan-100/65">Click &ldquo;Add Subject&rdquo; above to add your classes and track homework &amp; deadlines.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {subjects.map((subj) => {
            const subjTasks = tasks
              .filter((t) => t.subject_id === subj.id && (showCompleted || !t.completed))
              .sort((a, b) => Number(a.completed) - Number(b.completed) || a.due_date.localeCompare(b.due_date));

            return (
              <section key={subj.id} className="rounded-3xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/20 p-5 shadow-2xl space-y-4">
                {editingSubjectId === subj.id ? (
                  <form onSubmit={(e) => handleSaveSubjectEdit(e, subj.id)} className="border-b border-white/10 pb-3 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editSubjectName}
                        onChange={(e) => setEditSubjectName(e.target.value)}
                        required
                        className="flex-1 rounded-xl bg-white/10 border border-cyan-300/40 px-3 py-1.5 text-xs text-white focus:outline-none"
                      />
                      <button type="submit" title="Save changes" className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer">
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => setEditingSubjectId(null)} title="Cancel" className="p-1.5 rounded-lg bg-white/5 text-cyan-200/70 hover:text-white cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {SUBJECT_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setEditSubjectColor(c)}
                          style={{ backgroundColor: c }}
                          className={editSubjectColor === c ? "w-5 h-5 rounded-full transition cursor-pointer ring-2 ring-white scale-110" : "w-5 h-5 rounded-full transition cursor-pointer opacity-75 hover:opacity-100"}
                        />
                      ))}
                      <label
                        title="Pick custom color"
                        style={!SUBJECT_COLORS.includes(editSubjectColor) ? { backgroundColor: editSubjectColor } : undefined}
                        className={!SUBJECT_COLORS.includes(editSubjectColor) ? "w-5 h-5 rounded-full border border-white/30 flex items-center justify-center cursor-pointer transition hover:scale-110 ring-2 ring-white scale-110" : "w-5 h-5 rounded-full border border-white/30 flex items-center justify-center cursor-pointer transition hover:scale-110 bg-white/10 hover:bg-white/20"}
                      >
                        <Palette className="w-3 h-3 text-white drop-shadow" />
                        <input type="color" value={editSubjectColor} onChange={(e) => setEditSubjectColor(e.target.value)} className="sr-only" />
                      </label>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-3.5 h-3.5 rounded-full shadow" style={{ backgroundColor: subj.color }} />
                      <h3 className="text-base font-semibold text-amber-50">{subj.name}</h3>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-cyan-200/75">
                        {tasks.filter((t) => t.subject_id === subj.id && !t.completed).length} due
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => startEditSubject(subj)} title="Edit subject" className="p-1.5 rounded-lg text-cyan-200/45 hover:text-amber-200 hover:bg-white/5 transition cursor-pointer">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleDeleteSubject(subj.id)} title="Delete subject" className="p-1.5 rounded-lg text-cyan-200/45 hover:text-rose-300 hover:bg-white/5 transition cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
                <form onSubmit={(e) => handleAddTask(e, subj.id)} className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      placeholder="Homework, quiz, or deadline..."
                      value={taskTitles[subj.id] || ""}
                      onChange={(e) => setTaskTitles((prev) => ({ ...prev, [subj.id]: e.target.value }))}
                      required
                      className="sm:col-span-6 rounded-xl bg-white/5 border border-cyan-200/20 px-3 py-1.5 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
                    />
                    <input
                      type="date"
                      value={taskDates[subj.id] || defaultDate}
                      onChange={(e) => setTaskDates((prev) => ({ ...prev, [subj.id]: e.target.value }))}
                      required
                      className="sm:col-span-4 rounded-xl bg-white/5 border border-cyan-200/20 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-300"
                    />
                    <button type="submit" className="sm:col-span-2 flex items-center justify-center gap-1 rounded-xl bg-white hover:bg-sky-50 text-xs font-semibold text-[#183830] py-1.5 shadow cursor-pointer">
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Notes or chapters (optional)..."
                    value={taskNotes[subj.id] || ""}
                    onChange={(e) => setTaskNotes((prev) => ({ ...prev, [subj.id]: e.target.value }))}
                    className="w-full rounded-xl bg-white/5 border border-cyan-200/15 px-3 py-1.5 text-[11px] text-white placeholder:text-cyan-200/30 focus:outline-none focus:border-cyan-300"
                  />
                </form>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {subjTasks.length === 0 ? (
                    <p className="text-center text-xs text-cyan-200/50 py-3">All caught up for {subj.name}!</p>
                  ) : (
                    subjTasks.map((task) => {
                      const badge = getDueBadge(task.due_date);
                      return (
                        <div
                          key={task.id}
                          className={task.completed ? "flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition group bg-white/[0.02] border-white/5 opacity-60" : "flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition group bg-white/5 border-white/10 hover:border-cyan-300/30"}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleToggleTask(task)}
                              className={task.completed ? "mt-0.5 shrink-0 cursor-pointer text-emerald-400" : "mt-0.5 shrink-0 cursor-pointer text-cyan-200/60 hover:text-emerald-300"}
                            >
                              {task.completed ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                            </button>
                            <div className="min-w-0">
                              <p className={task.completed ? "text-xs font-medium line-through text-cyan-100/50" : "text-xs font-medium text-amber-50"}>{task.title}</p>
                              {task.notes && <p className="text-[11px] text-cyan-200/65 mt-0.5">{task.notes}</p>}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {!task.completed && (
                              <span className={"inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border " + badge.cls}>
                                <Calendar className="w-2.5 h-2.5" />
                                {badge.text}
                              </span>
                            )}
                            <button type="button" onClick={() => handleDeleteTask(task.id)} className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
