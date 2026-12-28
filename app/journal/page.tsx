"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSupabaseClient } from "@/lib/supabase/client";
import { ArrowLeft, BookHeart, Calendar, ChevronRight, Image as ImageIcon, Plus, Sparkles, Trash2, Upload, X } from "lucide-react";

type JournalEntry = {
  id: string;
  entry_date: string;
  title: string;
  content: string;
  image_urls: string[];
  created_at: string;
};

export default function JournalPage() {
  const supabase = useSupabaseClient();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [showComposer, setShowComposer] = useState(false);

  const [entryDate, setEntryDate] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; title: string; date: string } | null>(null);

  useEffect(() => {
    setEntryDate((prev) => prev || new Date().toISOString().split("T")[0]);
    fetchEntries();
  }, [supabase]);

  async function fetchEntries() {
    if (!supabase) return;
    setLoading(true);
    const { data } = await supabase
      .from("journal_entries")
      .select("*")
      .eq("mood", "journal")
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (data) setEntries(data as JournalEntry[]);
    setLoading(false);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    setFiles((prev) => [...prev, ...selected]);
    setPreviews((prev) => [...prev, ...selected.map((f) => URL.createObjectURL(f))]);
  }

  function removePendingFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !title.trim() || !content.trim()) return;
    setSaving(true);

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setSaving(false);
      return;
    }

    const uid = userData.user.id;
    const uploadedUrls: string[] = [];

    for (const file of files) {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `journal/${uid}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`; const { error: upErr } = await supabase.storage.from("moodboards").upload(path, file); if (!upErr) { const { data: pub } = supabase.storage.from("moodboards").getPublicUrl(path); if (pub?.publicUrl) uploadedUrls.push(pub.publicUrl); } } const { data: inserted } = await supabase .from("journal_entries") .insert({ user_id: uid, mood: "journal", entry_date: entryDate, title: title.trim(), content: content.trim(), image_urls: uploadedUrls, }) .select() .single(); if (inserted) { setEntries((prev) => [inserted as JournalEntry, ...prev]); setSelectedEntry(inserted as JournalEntry); } setTitle(""); setContent(""); setEntryDate(new Date().toISOString().split("T")[0]); setFiles([]); setPreviews([]); setShowComposer(false); setSaving(false); } async function handleDeleteEntry(id: string) { if (!supabase) return; await supabase.from("journal_entries").delete().eq("id", id); setEntries((prev) => prev.filter((item) => item.id !== id)); if (selectedEntry?.id === id) setSelectedEntry(null); } const allPhotos = entries.flatMap((entry) => (entry.image_urls || []).map((url) => ({ url, title: entry.title, date: entry.entry_date, entryId: entry.id })) ); const formatDate = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }); const ImgTag = "img" as unknown as React.ElementType; return ( <div className="min-h-screen p-5 sm:p-8 max-w-7xl space-y-6"> <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"> <div> <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/75">Reflections & Memories</p> <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50 mt-1">Journal</h1> <p className="text-xs text-cyan-100/70 mt-1">Click any entry on the left to read it in full, and browse all your snapshots on the right.</p> </div> <button type="button" onClick={() => setShowComposer((v) => !v)} className="self-start sm:self-auto flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-sky-50 text-[#183830] font-semibold text-xs font-medium shadow-lg transition cursor-pointer" > <Plus className="w-4 h-4" /> Add Entry </button> </div> {showComposer && ( <form onSubmit={handleSaveEntry} className="rounded-2xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/25 p-5 sm:p-6 shadow-2xl space-y-4"> <div className="flex items-center justify-between"> <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2"> <Sparkles className="w-4 h-4 text-cyan-300" /> New Journal Entry </h2> <button type="button" onClick={() => setShowComposer(false)} className="text-cyan-200/60 hover: cursor-pointer"> <X className="w-4 h-4" /> </button> </div> <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"> <div> <label className="block text-[11px] uppercase tracking-wider text-cyan-200/70 mb-1">Date</label> <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} required className="w-full rounded-xl bg-white/5 border border-cyan-200/20 px-3 py-2 text-xs focus:outline-none focus:border-cyan-300" /> </div> <div className="sm:col-span-2"> <label className="block text-[11px] uppercase tracking-wider text-cyan-200/70 mb-1">Entry Title</label> <input type="text" placeholder="e.g., Went to eat!, First week of 2027..." value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full rounded-xl bg-white/5 border border-cyan-200/20 px-3 py-2 text-xs placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300" /> </div> </div> <div> <label className="block text-[11px] uppercase tracking-wider text-cyan-200/70 mb-1">Journal Entry</label> <textarea rows={4} placeholder="Write your thoughts freely..." value={content} onChange={(e) => setContent(e.target.value)} required className="w-full rounded-xl bg-white/5 border border-cyan-200/20 p-3 text-sm placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300 leading-relaxed" /> </div> <div className="flex flex-wrap items-center justify-between gap-3 pt-1"> <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-cyan-200/20 text-xs text-cyan-100 cursor-pointer transition"> <Upload className="w-3.5 h-3.5 text-cyan-300" /> <span>Upload Pictures</span> <input type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" /> </label> <div className="flex items-center gap-2"> <button type="button" onClick={() => setShowComposer(false)} className="px-4 py-2 rounded-xl text-xs text-cyan-200/70 hover: cursor-pointer">Cancel</button> <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-white hover:bg-sky-50 disabled:opacity-50 text-xs font-semibold text-[#183830] shadow-lg cursor-pointer transition"> {saving ? "Saving..." : "Save Entry"} </button> </div> </div> {previews.length > 0 && ( <div className="flex flex-wrap gap-3 pt-2 border-t border-white/10"> {previews.map((src, idx) => ( <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-cyan-200/30"> <ImgTag src={src} alt="Preview" className="w-full h-full object-cover" /> <button type="button" onClick={() => removePendingFile(idx)} className="absolute top-1 right-1 p-0.5 rounded-full bg-black/70 hover:bg-rose-500 cursor-pointer"> <X className="w-3 h-3" /> </button> </div> ))} </div> )} </form> )} <AnimatePresence mode="wait"> <motion.div key={selectedEntry ?`reader-${selectedEntry.id}` : "split-list"}
          initial={{ opacity: 0, y: 8, scale: 0.992 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.992 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className={`grid grid-cols-1 ${selectedEntry ? "" : "lg:grid-cols-2"} gap-6 items-start`}
        >
        <section className="rounded-2xl bg-[#07262C]/80 backdrop-blur-md border border-cyan-200/20 p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2">
              <BookHeart className="w-4 h-4 text-cyan-300" />
              Journal Entries ({entries.length})
            </h2>
            {selectedEntry && (
              <button type="button" onClick={() => setSelectedEntry(null)} className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:text-amber-200 transition cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" />
                All Entries
              </button>
            )}
          </div>

          {loading ? (
            <p className="py-8 text-center text-xs text-cyan-200/60">Loading entries...</p>
          ) : selectedEntry ? (
            <article className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-300/85 mb-1">
                    <Calendar className="w-3 h-3" />
                    {formatDate(selectedEntry.entry_date)}
                  </div>
                  <h3 className="text-lg font-semibold text-amber-50">{selectedEntry.title}</h3>
                </div>
                <button type="button" onClick={() => handleDeleteEntry(selectedEntry.id)} title="Delete entry" className="p-1.5 rounded-lg text-cyan-200/45 hover:text-rose-300 hover:bg-white/5 transition cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-cyan-50/90 whitespace-pre-wrap leading-relaxed border-t border-white/10 pt-3">{selectedEntry.content}</p>
              {selectedEntry.image_urls && selectedEntry.image_urls.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                  {selectedEntry.image_urls.map((url, idx) => (
                    <button key={idx} type="button" onClick={() => setLightbox({ url, title: selectedEntry.title, date: selectedEntry.entry_date })} className="relative aspect-square rounded-xl overflow-hidden border border-cyan-200/20 hover:border-amber-200/60 transition cursor-pointer group/img">
                      <ImgTag src={url} alt={selectedEntry.title} className="w-full h-full object-cover group-hover/img:scale-105 transition duration-300" />
                    </button>
                  ))}
                </div>
              )}
            </article>
          ) : entries.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-amber-50 font-medium">No journal entries yet</p>
              <p className="text-xs text-cyan-100/65">Click &ldquo;Add Entry&rdquo; above to write your first entry.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {entries.map((entry) => (
                <div key={entry.id} onClick={() => setSelectedEntry(entry)} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 hover:bg-white/10 border border-cyan-200/15 hover:border-cyan-300/40 px-4 py-3 transition cursor-pointer group">
                  <div className="min-w-0">
                    <p className="text-[11px] text-cyan-300/80 flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 shrink-0" />
                      {formatDate(entry.entry_date)}
                    </p>
                    <h3 className="text-sm font-medium text-amber-50 truncate mt-0.5">{entry.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {entry.image_urls?.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-cyan-400/15 text-cyan-200 border border-cyan-300/20">
                        <ImageIcon className="w-2.5 h-2.5" />
                        {entry.image_urls.length}
                      </span>
                    )}
                    <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteEntry(entry.id); }} title="Delete entry" className="p-1 text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <ChevronRight className="w-4 h-4 text-cyan-200/50 group-hover:text-amber-200 transition" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        {!selectedEntry && (
        <section className="rounded-2xl bg-[#07262C]/80 backdrop-blur-md border border-cyan-200/20 p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-cyan-300" />
              Photo Gallery ({allPhotos.length})
            </h2>
          </div>

          {allPhotos.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <ImageIcon className="w-8 h-8 text-cyan-300/40 mx-auto" />
              <p className="text-sm text-amber-50 font-medium">No photos uploaded yet</p>
              <p className="text-xs text-cyan-100/65">Pictures you upload inside any journal entry will appear here automatically.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {allPhotos.map((photo, idx) => (
                <button
                  key={`${photo.entryId}-${idx}`}
                  type="button"
                  onClick={() => setLightbox(photo)}
                  className="relative aspect-square rounded-xl overflow-hidden border border-cyan-200/20 hover:border-amber-200/70 shadow-lg transition cursor-pointer group text-left"
                >
                  <ImgTag src={photo.url} alt={photo.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 opacity-0 group-hover:opacity-100 transition">
                    <p className="text-[11px] font-medium text-amber-50 truncate">{photo.title}</p>
                    <p className="text-[10px] text-cyan-200/80">{photo.date}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
        </motion.div>
      </AnimatePresence>

      {lightbox && (
        <div onClick={() => setLightbox(null)} className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="relative max-w-3xl w-full rounded-2xl bg-[#07262C] border border-cyan-200/30 p-3 shadow-2xl space-y-2">
            <ImgTag src={lightbox.url} alt={lightbox.title} className="w-full max-h-[75vh] object-contain rounded-xl bg-black/40" />
            <div className="flex items-center justify-between px-2 py-1">
              <div>
                <p className="text-sm font-medium text-amber-50">{lightbox.title}</p>
                <p className="text-xs text-cyan-200/70">{lightbox.date}</p>
              </div>
              <button type="button" onClick={() => setLightbox(null)} className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
