"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { ArrowLeft, BookOpen, Bot, ChevronRight, Clock, FileText, Film, Folder, Layers, Maximize2, Minimize2, Pause, Play, Plus, RotateCcw, Send, Sparkles, StickyNote, Trash2, Upload } from "lucide-react";

interface Subject { id: string; name: string; color: string; exam_date: string | null; }
interface SubSubject { id: string; subject_id: string; name: string; }
interface Flashcard { id: string; subject: string; sub_subject?: string | null; question: string; answer: string; }
interface StudyMaterial { id: string; subject_id: string; sub_subject_id: string; kind: "note" | "past_paper"; title: string; content?: string | null; file_url?: string | null; }
interface StudySession { id: string; subject: string; duration_minutes: number; }

const COLORS = ["#ffffff", "#38BDF8", "#8FB359", "#F472B6", "#FBBF24", "#A78BFA"];

export default function StudyHubPage() {
  const supabase = useSupabaseClient();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [openSubjectId, setOpenSubjectId] = useState<string | null>(null);
  const [openTopicId, setOpenTopicId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"notes" | "flashcards" | "papers">("notes");

  const [showAddSubject, setShowAddSubject] = useState(false);
  const [newSubName, setNewSubName] = useState("");
  const [newSubExam, setNewSubExam] = useState("");
  const [newSubColor, setNewSubColor] = useState(COLORS[0]);

  const [subSubjects, setSubSubjects] = useState<SubSubject[]>([]);
  const [showAddTopic, setShowAddTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState("");

  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [paperTitle, setPaperTitle] = useState("");
  const [paperUrl, setPaperUrl] = useState("");
  const [uploadingPaper, setUploadingPaper] = useState(false);
  const paperFileRef = useRef<HTMLInputElement | null>(null);

  const [cards, setCards] = useState<Flashcard[]>([]);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");

  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [liveTime, setLiveTime] = useState<string>("");
  const [focusMins, setFocusMins] = useState(25);
  const [breakMins, setBreakMins] = useState(5);
  const [focusInput, setFocusInput] = useState("25");
  const [breakInput, setBreakInput] = useState("5");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [studyAmbient, setStudyAmbient] = useState(false);
  const [timerFullscreen, setTimerFullscreen] = useState(false);

  async function enterFocusFullscreen() {
    setTimerFullscreen(true);
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {}
  }

  async function exitFocusFullscreen() {
    setTimerFullscreen(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {}
  }

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) setTimerFullscreen(false);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const [aiInput, setAiInput] = useState("");
  const [aiMessages, setAiMessages] = useState<{ role: "user" | "ai"; text: string }[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [genCardsLoading, setGenCardsLoading] = useState(false);

  const openSubject = subjects.find((s) => s.id === openSubjectId) || null;
  const subjectTopics = openSubject ? subSubjects.filter((t) => t.subject_id === openSubject.id) : [];
  const openTopic = subjectTopics.find((t) => t.id === openTopicId) || null;
  const contextLabel = openSubject ? (openTopic ? `${openSubject.name} — ${openTopic.name}` : openSubject.name) : "General";
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [subRes, topicRes, matRes, cardRes, sesRes] = await Promise.all([
        supabase.from("study_subjects").select("*").eq("user_id", user.id).order("created_at", { ascending: true }),
        supabase.from("study_sub_subjects").select("*").eq("user_id", user.id).order("created_at", { ascending: true }),
        supabase.from("study_materials").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("study_notes").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("study_sessions").select("id, subject, duration_minutes").eq("user_id", user.id),
      ]);
      if (!active) return;
      if (subRes.data) setSubjects(subRes.data);
      if (topicRes.data) setSubSubjects(topicRes.data);
      if (matRes.data) setMaterials(matRes.data as StudyMaterial[]);
      if (cardRes.data) setCards(cardRes.data);
      if (sesRes.data) setSessions(sesRes.data);
    })();
    return () => { active = false; };
  }, [supabase]);

  useEffect(() => {
    const updateClock = () => {
      setLiveTime(
        new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (mode === "focus" && supabase && openSubject) {
            const logged = focusMins;
            supabase.auth.getUser().then(({ data: { user } }) => {
              if (!user) return;
              supabase.from("study_sessions").insert({ user_id: user.id, subject: openSubject.name, duration_minutes: logged }).select("id, subject, duration_minutes").single().then(({ data }) => { if (data) setSessions((s) => [...s, data]); });
            });
          }
          return mode === "focus" ? breakMins * 60 : focusMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, mode, supabase, openSubject, focusMins, breakMins]);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !newSubName.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("study_subjects").insert({ user_id: user.id, name: newSubName.trim(), color: newSubColor, exam_date: newSubExam || null }).select("*").single();
    if (data) setSubjects((prev) => [...prev, data]);
    setNewSubName(""); setNewSubExam(""); setShowAddSubject(false);
  };

  const handleDeleteSubject = async (id: string) => {
    if (!supabase) return;
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    if (openSubjectId === id) { setOpenSubjectId(null); setOpenTopicId(null); }
    await supabase.from("study_subjects").delete().eq("id", id);
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !openSubject || !newTopicName.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("study_sub_subjects").insert({ user_id: user.id, subject_id: openSubject.id, name: newTopicName.trim() }).select("*").single();
    if (data) setSubSubjects((prev) => [...prev, data]);
    setNewTopicName(""); setShowAddTopic(false);
  };

  const handleDeleteTopic = async (id: string) => {
    if (!supabase) return;
    setSubSubjects((prev) => prev.filter((t) => t.id !== id));
    if (openTopicId === id) setOpenTopicId(null);
    await supabase.from("study_sub_subjects").delete().eq("id", id);
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !openSubject || !openTopic || !noteBody.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("study_materials").insert({ user_id: user.id, subject_id: openSubject.id, sub_subject_id: openTopic.id, kind: "note", title: noteTitle.trim() || "Untitled Note", content: noteBody.trim() }).select("*").single();
    if (data) setMaterials((prev) => [data as StudyMaterial, ...prev]);
    setNoteTitle(""); setNoteBody("");
  };

  const handleAddPaperLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !openSubject || !openTopic || !paperTitle.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("study_materials").insert({ user_id: user.id, subject_id: openSubject.id, sub_subject_id: openTopic.id, kind: "past_paper", title: paperTitle.trim(), file_url: paperUrl.trim() || null }).select("*").single();
    if (data) setMaterials((prev) => [data as StudyMaterial, ...prev]);
    setPaperTitle(""); setPaperUrl("");
  };

  const handleUploadPaperFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !supabase || !openSubject || !openTopic) return;
    setUploadingPaper(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const clean = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const path = `${user.id}/papers/${clean}`;
      const { error } = await supabase.storage.from("moodboards").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: pub } = supabase.storage.from("moodboards").getPublicUrl(path);
      const { data } = await supabase.from("study_materials").insert({ user_id: user.id, subject_id: openSubject.id, sub_subject_id: openTopic.id, kind: "past_paper", title: paperTitle.trim() || file.name, file_url: pub.publicUrl }).select("*").single();
      if (data) setMaterials((prev) => [data as StudyMaterial, ...prev]);
      setPaperTitle("");
    } finally { setUploadingPaper(false); if (paperFileRef.current) paperFileRef.current.value = ""; }
  };

  const handleDeleteMaterial = async (id: string) => {
    if (!supabase) return;
    setMaterials((prev) => prev.filter((m) => m.id !== id));
    await supabase.from("study_materials").delete().eq("id", id);
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !openSubject || !newQ.trim() || !newA.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("study_notes").insert({ user_id: user.id, subject: openSubject.name, sub_subject: openTopic?.name || null, question: newQ.trim(), answer: newA.trim() }).select("*").single();
    if (data) setCards((prev) => [data, ...prev]);
    setNewQ(""); setNewA("");
  };

  const handleDeleteCard = async (id: string) => {
    if (!supabase) return;
    setCards((prev) => prev.filter((c) => c.id !== id));
    await supabase.from("study_notes").delete().eq("id", id);
  };

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || aiLoading) return;
    const q = aiInput.trim();
    setAiMessages((prev) => [...prev, { role: "user", text: q }]); setAiInput(""); setAiLoading(true);
    try {
      const res = await fetch("/api/study-ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: q, subject: contextLabel, mode: "tutor" }) });
      const data = await res.json();
      setAiMessages((prev) => [...prev, { role: "ai", text: data.reply || data.error || "No response" }]);
    } catch { setAiMessages((prev) => [...prev, { role: "ai", text: "Could not reach AI Tutor." }]); } finally { setAiLoading(false); }
  };

  const handleAiFlashcards = async () => {
    if (!supabase || !openSubject || genCardsLoading) return;
    setGenCardsLoading(true);
    try {
      const res = await fetch("/api/study-ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: `Create 3 essential exam flashcards for ${contextLabel}`, subject: contextLabel, mode: "flashcards" }) });
      const data = await res.json();
      const parsed = JSON.parse(data.reply);
      const { data: { user } } = await supabase.auth.getUser();
      if (user && Array.isArray(parsed)) {
        for (const item of parsed) {
          if (!item.question || !item.answer) continue;
          const { data: saved } = await supabase.from("study_notes").insert({ user_id: user.id, subject: openSubject.name, sub_subject: openTopic?.name || null, question: item.question, answer: item.answer }).select("*").single();
          if (saved) setCards((prev) => [saved, ...prev]);
        }
      }
    } catch {} finally { setGenCardsLoading(false); }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const topicNotes = openTopic ? materials.filter((m) => m.sub_subject_id === openTopic.id && m.kind === "note") : [];
  const topicPapers = openTopic ? materials.filter((m) => m.sub_subject_id === openTopic.id && m.kind === "past_paper") : [];
  const topicCards = cards.filter((c) => (!openSubject || c.subject === openSubject.name) && (!openTopic || c.sub_subject === openTopic.name));
  const totalMinutes = sessions.filter((s) => !openSubject || s.subject === openSubject.name).reduce((acc, s) => acc + s.duration_minutes, 0);
  const VideoTag = "video" as unknown as React.ElementType;
  return (
    <div className="relative min-h-screen p-5 sm:p-8 text-white space-y-6">
      {studyAmbient && <VideoTag src="/moodboard/study-loop.mp4" autoPlay loop muted playsInline className="fixed inset-0 w-full h-full object-cover -z-10 opacity-85 pointer-events-none" />}
      <div className="bg-[#07262C]/75 backdrop-blur-md border border-cyan-200/20 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-cyan-200/75">
              <button type="button" onClick={() => { setOpenSubjectId(null); setOpenTopicId(null); }} className="hover:text-white cursor-pointer">All Subjects</button>
              {openSubject && <><ChevronRight className="w-3.5 h-3.5" /><button type="button" onClick={() => setOpenTopicId(null)} className="hover:text-white cursor-pointer">{openSubject.name}</button></>}
              {openTopic && <><ChevronRight className="w-3.5 h-3.5" /><span className="text-amber-200 font-medium">{openTopic.name}</span></>}</div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50 mt-1">{openTopic ? openTopic.name : openSubject ? openSubject.name : "Study Hub"}</h1>
          </div>
          <div className="flex items-center gap-2">
            {(openSubject || openTopic) && (
              <button type="button" onClick={() => { if (openTopic) setOpenTopicId(null); else setOpenSubjectId(null); }} className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-cyan-200/25 text-xs font-medium text-cyan-50 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /><span>Back</span>
              </button>
            )}
            <button type="button" onClick={() => setStudyAmbient((v) => !v)} className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium border transition cursor-pointer ${studyAmbient ? "bg-white text-[#183830] font-semibold border-amber-200/60" : "bg-white/10 border-cyan-200/25 text-cyan-100 hover:bg-white/15"}`}> <Film className="w-3.5 h-3.5" /><span>{studyAmbient ? "Rainy Window On" : "Study Backdrop"}</span> </button> </div> </div> {!openSubject && ( <div className="space-y-3 pt-2"> <div className="flex items-center justify-between"> <p className="text-xs uppercase tracking-wider text-cyan-200/70">Your Subjects ({subjects.length})</p> <button type="button" onClick={() => setShowAddSubject((v) => !v)} className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#183830] font-semibold hover:bg-sky-50 text-xs font-medium shadow-md cursor-pointer"><Plus className="w-3.5 h-3.5" /><span>Add Subject</span></button> </div> {showAddSubject && ( <form onSubmit={handleAddSubject} className="p-3.5 rounded-2xl bg-white/5 border border-cyan-200/15 flex flex-wrap items-center gap-2.5"> <input type="text" required value={newSubName} onChange={(e) => setNewSubName(e.target.value)} placeholder="Subject name (e.g., Maths, Physics, Chemistry)..." className="flex-1 min-w-[200px] bg-white/10 border border-cyan-200/25 rounded-xl px-3 py-1.5 text-xs placeholder:text-cyan-200/45 focus:outline-none" /> <input type="date" value={newSubExam} onChange={(e) => setNewSubExam(e.target.value)} className="bg-white/10 border border-cyan-200/25 rounded-xl px-3 py-1.5 text-xs text-cyan-100 [color-scheme:dark]" /> <div className="flex items-center gap-1.5">{COLORS.map((c) => <button key={c} type="button" onClick={() => setNewSubColor(c)} className={`w-5 h-5 rounded-full cursor-pointer ${newSubColor === c ? "ring-2 ring-white scale-110" : "opacity-70"}`} style={{ backgroundColor: c }} />)}</div>
                <button type="submit" className="px-4 py-1.5 rounded-xl bg-[#8FB359] text-[#07262C] text-xs font-semibold cursor-pointer">Save</button>
              </form>
            )}
            {subjects.length === 0 ? <p className="text-xs text-cyan-200/55 py-4">No subjects yet—click "+ Add Subject" to create Maths, Physics, or Chemistry!</p> : (
              <div className="divide-y divide-cyan-200/10 rounded-2xl border border-cyan-200/15 overflow-hidden bg-white/5">
                {subjects.map((sub) => {
                  const topicCount = subSubjects.filter((t) => t.subject_id === sub.id).length;
                  return (
                    <div key={sub.id} onClick={() => setOpenSubjectId(sub.id)} className="flex items-center justify-between px-4 py-3.5 hover:bg-white/10 transition cursor-pointer group">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${sub.color}30`, border: `1px solid ${sub.color}` }}><Folder className="w-4 h-4" style={{ color: sub.color }} /></div>
                        <div>
                          <p className="text-sm font-medium text-white group-hover:text-amber-200 transition">{sub.name}</p>
                          <p className="text-[11px] text-cyan-200/60">{topicCount} {topicCount === 1 ? "sub-topic" : "sub-topics"}{sub.exam_date ? ` • Exam: ${sub.exam_date}`: ""}</p> </div> </div> <div className="flex items-center gap-3"> <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteSubject(sub.id); }} className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer"><Trash2 className="w-4 h-4" /></button> <ChevronRight className="w-4 h-4 text-cyan-200/60 group-hover:translate-x-0.5 transition" /> </div> </div> ); })} </div> )} </div> )} {openSubject && !openTopic && ( <div className="space-y-3 pt-2"> <div className="flex items-center justify-between"> <p className="text-xs uppercase tracking-wider text-cyan-200/70">Sub-Topics inside {openSubject.name} ({subjectTopics.length})</p> <button type="button" onClick={() => setShowAddTopic((v) => !v)} className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#183830] font-semibold hover:bg-sky-50 text-xs font-medium shadow-md cursor-pointer"><Plus className="w-3.5 h-3.5" /><span>Add Sub-Topic</span></button> </div> {showAddTopic && ( <form onSubmit={handleAddTopic} className="p-3.5 rounded-2xl bg-white/5 border border-cyan-200/15 flex items-center gap-2"> <input type="text" required value={newTopicName} onChange={(e) => setNewTopicName(e.target.value)} placeholder={`Sub-topic name (e.g., Kinematics, Electromagnetism)...`} className="flex-1 bg-white/10 border border-cyan-200/25 rounded-xl px-3 py-1.5 text-xs text-white placeholder:text-cyan-200/45 focus:outline-none" />
                <button type="submit" className="px-4 py-1.5 rounded-xl bg-[#8FB359] text-[#07262C] text-xs font-semibold cursor-pointer">Save</button>
              </form>
            )}
            {subjectTopics.length === 0 ? <p className="text-xs text-cyan-200/55 py-4">No sub-topics inside {openSubject.name} yet—click "+ Add Sub-Topic" to create your first chapter folder!</p> : (
              <div className="divide-y divide-cyan-200/10 rounded-2xl border border-cyan-200/15 overflow-hidden bg-white/5">
                {subjectTopics.map((topic) => {
                  const noteCnt = materials.filter((m) => m.sub_subject_id === topic.id && m.kind === "note").length;
                  const paperCnt = materials.filter((m) => m.sub_subject_id === topic.id && m.kind === "past_paper").length;
                  const cardCnt = cards.filter((c) => c.subject === openSubject.name && c.sub_subject === topic.name).length;
                  return (
                    <div key={topic.id} onClick={() => setOpenTopicId(topic.id)} className="flex items-center justify-between px-4 py-3.5 hover:bg-white/10 transition cursor-pointer group">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-cyan-400/15 border border-cyan-300/30 flex items-center justify-center"><Folder className="w-4 h-4 text-cyan-300" /></div>
                        <div>
                          <p className="text-sm font-medium text-white group-hover:text-amber-200 transition">{topic.name}</p>
                          <p className="text-[11px] text-cyan-200/60">{noteCnt} notes • {cardCnt} flashcards • {paperCnt} past papers</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteTopic(topic.id); }} className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                        <ChevronRight className="w-4 h-4 text-cyan-200/60 group-hover:translate-x-0.5 transition" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {openSubject && openTopic && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button type="button" onClick={() => setActiveTab("notes")} className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${activeTab === "notes" ? "bg-white text-[#183830] font-semibold border-amber-200/60" : "bg-white/10 border-cyan-200/20 text-cyan-100/80"}`}><StickyNote className="w-3.5 h-3.5" /><span>Notes ({topicNotes.length})</span></button>
                <button type="button" onClick={() => setActiveTab("flashcards")} className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${activeTab === "flashcards" ? "bg-white text-[#183830] font-semibold border-amber-200/60" : "bg-white/10 border-cyan-200/20 text-cyan-100/80"}`}><Layers className="w-3.5 h-3.5" /><span>Flashcards ({topicCards.length})</span></button>
                <button type="button" onClick={() => setActiveTab("papers")} className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${activeTab === "papers" ? "bg-white text-[#183830] font-semibold border-amber-200/60" : "bg-white/10 border-cyan-200/20 text-cyan-100/80"}`}><FileText className="w-3.5 h-3.5" /><span>Past Papers ({topicPapers.length})</span></button>
              </div>
              {activeTab === "flashcards" && <button type="button" disabled={genCardsLoading} onClick={handleAiFlashcards} className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-cyan-400/20 hover:bg-cyan-400/30 border border-cyan-300/40 text-xs font-medium text-cyan-50 cursor-pointer"><Sparkles className="w-3.5 h-3.5 text-white" /><span>{genCardsLoading ? "Generating..." : "AI Generate 3 Cards"}</span></button>}
            </div>

            {activeTab === "notes" && (
              <div className="space-y-3">
                <form onSubmit={handleAddNote} className="space-y-2 bg-white/5 p-4 rounded-2xl border border-cyan-200/15">
                  <input type="text" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Note title..." className="w-full bg-white/10 border border-cyan-200/20 rounded-xl px-3 py-1.5 text-xs font-medium text-white placeholder:text-cyan-200/45 focus:outline-none" />
                  <textarea rows={3} required value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder={`Write your ${openTopic.name} study notes, formulas, or key takeaways...`} className="w-full bg-white/10 border border-cyan-200/20 rounded-xl px-3 py-2 text-xs placeholder:text-cyan-200/45 focus:outline-none resize-none" /> <button type="submit" className="px-4 py-1.5 rounded-xl bg-[#8FB359] text-[#07262C] text-xs font-semibold cursor-pointer">Save Note</button> </form> <div className="grid grid-cols-1 md:grid-cols-2 gap-3"> {topicNotes.map((n) => ( <div key={n.id} className="p-4 rounded-2xl bg-white/8 border border-cyan-200/15 flex items-start justify-between gap-2"> <div><p className="text-xs font-semibold text-amber-200">{n.title}</p><p className="text-xs text-cyan-50/90 whitespace-pre-wrap mt-1">{n.content}</p></div> <button type="button" onClick={() => handleDeleteMaterial(n.id)} className="text-cyan-200/40 hover:text-rose-300 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button> </div> ))} </div> </div> )} {activeTab === "flashcards" && ( <div className="space-y-3"> <form onSubmit={handleAddCard} className="grid grid-cols-1 sm:grid-cols-12 gap-2"> <input type="text" value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="Front (Question)..." className="sm:col-span-5 bg-white/10 border border-cyan-200/20 rounded-xl px-3 py-2 text-xs placeholder:text-cyan-200/45 focus:outline-none" /> <input type="text" value={newA} onChange={(e) => setNewA(e.target.value)} placeholder="Back (Answer)..." className="sm:col-span-5 bg-white/10 border border-cyan-200/20 rounded-xl px-3 py-2 text-xs placeholder:text-cyan-200/45 focus:outline-none" /> <button type="submit" className="sm:col-span-2 py-2 px-3 rounded-xl bg-white text-[#183830] font-semibold text-xs font-medium cursor-pointer">Add Card</button> </form> <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"> {topicCards.map((card) => { const flipped = !!flippedIds[card.id]; return ( <div key={card.id} onClick={() => setFlippedIds((p) => ({ ...p, [card.id]: !p[card.id] }))} className="p-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-cyan-200/20 min-h-[110px] flex flex-col justify-between cursor-pointer"> <div className="flex items-center justify-between text-[10px] uppercase text-cyan-200/60"><span>{flipped ? "Answer" : "Question"} • Flip</span><button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteCard(card.id); }} className="hover:text-rose-300"><Trash2 className="w-3.5 h-3.5" /></button></div> <p className={`text-xs mt-2 ${flipped ? "text-amber-200 font-medium" : "text-white"}`}>{flipped ? card.answer : card.question}</p> </div> ); })} </div> </div> )} {activeTab === "papers" && ( <div className="space-y-3"> <input ref={paperFileRef} type="file" accept=".pdf,image/*,.doc,.docx" onChange={handleUploadPaperFile} className="hidden" /> <form onSubmit={handleAddPaperLink} className="flex flex-wrap items-center gap-2 bg-white/5 p-3.5 rounded-2xl border border-cyan-200/15"> <input type="text" required value={paperTitle} onChange={(e) => setPaperTitle(e.target.value)} placeholder="Past paper title (e.g., May 2025 Paper 1)..." className="flex-1 min-w-[180px] bg-white/10 border border-cyan-200/20 rounded-xl px-3 py-1.5 text-xs placeholder:text-cyan-200/45 focus:outline-none" /> <input type="url" value={paperUrl} onChange={(e) => setPaperUrl(e.target.value)} placeholder="Optional link URL..." className="flex-1 min-w-[160px] bg-white/10 border border-cyan-200/20 rounded-xl px-3 py-1.5 text-xs placeholder:text-cyan-200/45 focus:outline-none" /> <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-[#8FB359] text-[#07262C] text-xs font-semibold cursor-pointer">Save Link</button> <button type="button" disabled={uploadingPaper} onClick={() => paperFileRef.current?.click()} className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-[#183830] font-semibold text-xs font-medium cursor-pointer"><Upload className="w-3.5 h-3.5" /><span>{uploadingPaper ? "Uploading..." : "Upload PDF"}</span></button> </form> <div className="divide-y divide-cyan-200/10 rounded-2xl border border-cyan-200/15 overflow-hidden bg-white/5"> {topicPapers.map((p) => ( <div key={p.id} className="flex items-center justify-between px-4 py-3 text-xs"> <div className="flex items-center gap-2.5"><FileText className="w-4 h-4 " />{p.file_url ? <a href={p.file_url} target="_blank" rel="noreferrer" className="text-cyan-100 hover:text-amber-200 underline">{p.title}</a> : <span>{p.title}</span>}</div> <button type="button" onClick={() => handleDeleteMaterial(p.id)} className="text-cyan-200/40 hover:text-rose-300 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button> </div> ))} </div> </div> )} </div> )} </div> {timerFullscreen && ( <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-[#061822]/92 backdrop-blur-3xl "> {liveTime && (<div className="fixed top-6 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-white/10 border border-cyan-200/25 px-4 py-1.5 text-xs sm:text-sm font-mono text-amber-100 backdrop-blur-md shadow-lg"><span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" /><span>{liveTime}</span></div>)}
        <button type="button" onClick={exitFocusFullscreen} className="fixed top-6 right-6 flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white text-[#183830] font-semibold border border-cyan-200/25 text-xs font-medium text-cyan-50 shadow-xl transition cursor-pointer" > <Minimize2 className="w-4 h-4" /> <span>Exit Fullscreen</span> </button> <div className="flex gap-2 mb-6"> <button type="button" onClick={() => { setRunning(false); setMode("focus"); setSecondsLeft(focusMins * 60); }} className={`px-5 py-2 rounded-full text-xs font-medium transition cursor-pointer ${mode === "focus" ? "bg-white text-[#183830] font-semibold shadow-lg" : "bg-white/10 text-cyan-100/75"}`}
            >
              Focus ({focusMins}m)
            </button>
            <button
              type="button"
              onClick={() => { setRunning(false); setMode("break"); setSecondsLeft(breakMins * 60); }}
              className={`px-5 py-2 rounded-full text-xs font-medium transition cursor-pointer ${mode === "break" ? "bg-[#8FB359] text-[#07262C] font-semibold shadow-lg" : "bg-white/10 text-cyan-100/75"}`}
            >
              Break ({breakMins}m)
            </button>
          </div>

          <p className="text-xs uppercase tracking-[0.25em] text-cyan-200/75 mb-3">
            {openSubject ? contextLabel : "Deep Focus Session"}
          </p>

          <div className="text-7xl sm:text-9xl font-semibold tracking-tight text-amber-50 font-mono my-4 drop-shadow-2xl">
            {mins}:{secs}
          </div>

          <div className="flex items-center gap-4 mt-6">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-white text-[#183830] font-semibold hover:bg-sky-50 text-base font-medium shadow-2xl transition cursor-pointer"
            >
              {running ? <><Pause className="w-5 h-5" /><span>Pause</span></> : <><Play className="w-5 h-5" /><span>Start</span></>}
            </button>
            <button
              type="button"
              onClick={() => { setRunning(false); setSecondsLeft(mode === "focus" ? focusMins * 60 : breakMins * 60); }}
              className="p-3.5 rounded-full bg-white/10 hover:bg-white/20 text-cyan-100 transition cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#07262C]/75 backdrop-blur-md border border-cyan-200/20 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4"><div className="flex items-center gap-2"><Clock className="w-4 h-4 text-white" /><h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-50">Focus Timer</h2></div><div className="flex items-center gap-2">{liveTime && (<span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-cyan-200/20 px-2.5 py-0.5 text-[11px] font-mono text-amber-100"><span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />{liveTime}</span>)}
              <span className="text-xs text-cyan-200/70">{(totalMinutes / 60).toFixed(1)} hrs logged</span><button type="button" onClick={enterFocusFullscreen} className="p-1.5 rounded-full bg-white/10 hover:bg-white text-[#183830] font-semibold text-cyan-100 hover: transition cursor-pointer" title="Fullscreen Timer"><Maximize2 className="w-3.5 h-3.5" /></button></div></div>
            <div className="flex gap-2 mb-3">
              <button type="button" onClick={() => { setRunning(false); setMode("focus"); setSecondsLeft(focusMins * 60); }} className={`flex-1 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${mode === "focus" ? "bg-white text-[#183830] font-semibold" : "bg-white/10 text-cyan-100/75"}`}>Focus ({focusMins}m)</button>
              <button type="button" onClick={() => { setRunning(false); setMode("break"); setSecondsLeft(breakMins * 60); }} className={`flex-1 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${mode === "break" ? "bg-[#8FB359] text-[#07262C] font-semibold" : "bg-white/10 text-cyan-100/75"}`}>Break ({breakMins}m)</button>
            </div>
            <div className="grid grid-cols-2 gap-2 mb-4 bg-white/5 p-2.5 rounded-2xl border border-cyan-200/10 text-[11px]">
              <label className="flex items-center justify-between gap-2 text-cyan-100/80"><span>Study (min)</span><input type="number" min={1} max={180} value={focusInput} onChange={(e) => { const raw = e.target.value.replace(/[^0-9]/g, ""); setFocusInput(raw); const num = Number(raw); if (raw !== "" && num >= 1) { const c = Math.min(180, num); setFocusMins(c); if (!running && mode === "focus") setSecondsLeft(c * 60); } }} onBlur={() => { const c = Math.max(1, Math.min(180, Number(focusInput) || 25)); setFocusMins(c); setFocusInput(String(c)); if (!running && mode === "focus") setSecondsLeft(c * 60); }} className="w-14 bg-white/10 border border-cyan-200/20 rounded-lg px-2 py-1 text-center text-white font-mono focus:outline-none" /></label>
              <label className="flex items-center justify-between gap-2 text-cyan-100/80"><span>Break (min)</span><input type="number" min={1} max={60} value={breakInput} onChange={(e) => { const raw = e.target.value.replace(/[^0-9]/g, ""); setBreakInput(raw); const num = Number(raw); if (raw !== "" && num >= 1) { const c = Math.min(60, num); setBreakMins(c); if (!running && mode === "break") setSecondsLeft(c * 60); } }} onBlur={() => { const c = Math.max(1, Math.min(60, Number(breakInput) || 5)); setBreakMins(c); setBreakInput(String(c)); if (!running && mode === "break") setSecondsLeft(c * 60); }} className="w-14 bg-white/10 border border-cyan-200/20 rounded-lg px-2 py-1 text-center text-white font-mono focus:outline-none" /></label>
            </div>
            <div className="text-center my-4"><div className="text-5xl sm:text-6xl font-semibold tracking-tight text-amber-50 font-mono">{mins}:{secs}</div><p className="text-xs text-cyan-200/65 mt-2">{openSubject ? `Studying: ${contextLabel}`: "Open a subject folder above"}</p></div> </div> <div className="flex items-center justify-center gap-3"> <button type="button" onClick={() => setRunning((r) => !r)} className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-[#183830] font-semibold hover:bg-sky-50 text-sm font-medium shadow-lg cursor-pointer">{running ? <><Pause className="w-4 h-4" /><span>Pause</span></> : <><Play className="w-4 h-4" /><span>Start</span></>}</button> <button type="button" onClick={() => { setRunning(false); setSecondsLeft(mode === "focus" ? focusMins * 60 : breakMins * 60); }} className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-cyan-100 cursor-pointer"><RotateCcw className="w-4 h-4" /></button> </div> </div> <div className="lg:col-span-7 bg-[#07262C]/75 backdrop-blur-md border border-cyan-200/20 rounded-3xl p-6 shadow-xl flex flex-col justify-between min-h-[340px]"> <div> <div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2"><Bot className="w-4 h-4 text-cyan-300" /><h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-50">AI Study Tutor</h2></div><span className="text-[11px] text-cyan-200/60">{contextLabel}</span></div> <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 mb-4"> {aiMessages.length === 0 && <p className="text-xs text-cyan-200/55 bg-white/5 p-3.5 rounded-2xl border border-cyan-200/10">Ask me to explain a concept, summarize your notes, or quiz you on {contextLabel}!</p>} {aiMessages.map((m, idx) => <div key={idx} className={`p-3 rounded-2xl text-xs whitespace-pre-wrap ${m.role === "user" ? "bg-white text-[#183830] font-semibold/25 border border-white/40 text-amber-50 ml-8" : "bg-white/10 border border-cyan-200/15 text-cyan-50 mr-8"}`}>{m.text}</div>)}
              {aiLoading && <p className="text-xs text-cyan-200/60 animate-pulse">Thinking...</p>}
            </div>
          </div>
          <form onSubmit={handleAskAi} className="flex gap-2">
            <input type="text" value={aiInput} onChange={(e) => setAiInput(e.target.value)} placeholder={`Ask AI Tutor about ${contextLabel}...`} className="flex-1 bg-white/10 border border-cyan-200/25 rounded-2xl px-3.5 py-2 text-xs text-white placeholder:text-cyan-200/45 focus:outline-none" />
            <button type="submit" disabled={aiLoading} className="px-4 py-2 rounded-2xl bg-white text-[#183830] font-semibold hover:bg-sky-50 disabled:opacity-50 text-xs font-medium flex items-center gap-1.5 cursor-pointer"><Send className="w-3.5 h-3.5" /><span>Ask</span></button>
          </form>
        </div>
      </div>
    </div>
  );
}
