"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Check, Plus, StickyNote, Trash2 } from "lucide-react";

interface QuickNote {
  id: string;
  title: string | null;
  content: string;
  created_at?: string;
}

export default function NotesScratchpad() {
  const supabase = useSupabaseClient();
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [noteTitle, setNoteTitle] = useState("");
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from("journal_entries")
        .select("id, title, content, created_at")
        .eq("user_id", user.id)
        .eq("mood", "quick_note")
        .order("created_at", { ascending: false })
        .limit(12);
      if (active && !error && data) setNotes(data);
    })();
    return () => {
      active = false;
    };
  }, [supabase]);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!supabase || !draft.trim() || saving) return;
    setSaving(true);
    setErrorMsg(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");

      const { data, error } = await supabase
        .from("journal_entries")
        .insert({
          title: noteTitle.trim() || "Untitled Note",
          content: draft.trim(),
          mood: "quick_note",
          user_id: user.id,
        })
        .select("id, title, content, created_at")
        .single();

      if (error) throw error;
      if (data) setNotes((prev) => [data, ...prev]);
      setNoteTitle("");
      setDraft("");
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1800);
    } catch (err) {
      setErrorMsg((err as Error)?.message || "Could not save note");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await supabase.from("journal_entries").delete().eq("id", id);
  };

  return (
    <div className="w-full bg-[#07262C]/70 backdrop-blur-md border border-cyan-200/20 rounded-3xl p-4 shadow-xl">
      <form onSubmit={handleSave} className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StickyNote className="w-4 h-4 text-pink-300" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-50">
              Quick Notes
            </h3>
          </div>

          <button
            type="submit"
            disabled={saving || !draft.trim()}
            className="flex items-center gap-1 px-3 py-1 rounded-full bg-white text-[#183830] font-semibold hover:bg-sky-50 disabled:opacity-50 text-[11px] font-medium transition cursor-pointer"
          >
            {justSaved ? (
              <>
                <Check className="w-3 h-3" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Plus className="w-3 h-3" />
                <span>Save Note</span>
              </>
            )}
          </button>
        </div>

        {errorMsg && <p className="text-[11px] text-rose-300">{errorMsg}</p>}

        <input
          type="text"
          value={noteTitle}
          onChange={(e) => setNoteTitle(e.target.value)}
          placeholder="Note title..."
          className="w-full bg-white/10 border border-cyan-200/20 rounded-xl px-3 py-1.5 text-xs font-medium text-white placeholder:text-cyan-200/45 focus:outline-none focus:border-cyan-300"
        />

        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write your note here..."
          rows={2}
          className="w-full bg-white/5 border border-cyan-200/15 rounded-2xl px-3.5 py-2 text-xs text-cyan-50 placeholder:text-cyan-200/40 focus:outline-none focus:border-cyan-300 resize-none"
        />
      </form>

      {notes.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-cyan-200/15 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
          {notes.map((note) => (
            <div
              key={note.id}
              className="flex items-start justify-between gap-2 p-2.5 rounded-2xl bg-white/5 border border-cyan-200/10 group"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-amber-200 truncate">
                  {note.title || "Untitled Note"}
                </p>
                <p className="text-[11px] text-cyan-50/85 whitespace-pre-wrap break-words mt-0.5">
                  {note.content}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(note.id)}
                className="text-cyan-200/35 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition shrink-0 cursor-pointer"
                aria-label="Delete note"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
