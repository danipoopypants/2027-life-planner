"use client";

import React, { useEffect, useState } from "react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Check, Edit3, FolderOpen, Globe, Plus, Sparkles, Trash2, Upload, X } from "lucide-react";

type ResourceApp = {
  id: string;
  title: string;
  url: string;
  icon_type: "favicon" | "emoji" | "image";
  icon_value: string;
  bg_color: string;
  created_at: string;
};

const APP_EMOJIS = ["📚", "🎓", "🧠", "💻", "📝", "🎨", "🎵", "📊", "🔬", "🌍", "⚡", "🔗"];
const APP_COLORS = ["#0D3B44", "#1E3A8A", "#4C1D95", "#831843", "#065F46", "#9A3412", "#1F2937"];

function normalizeUrl(raw: string) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function getFaviconUrl(rawUrl: string) {
  try {
    const u = new URL(normalizeUrl(rawUrl));
    return `https://google.com{u.hostname}&sz=128`;
  } catch {
    return "";
  }
}

export default function ResourcesPage() {
  const supabase = useSupabaseClient();
  const [apps, setApps] = useState<ResourceApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingApp, setEditingApp] = useState<ResourceApp | null>(null);

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [iconType, setIconType] = useState<"favicon" | "emoji" | "image">("favicon");
  const [selectedEmoji, setSelectedEmoji] = useState(APP_EMOJIS[0]);
  const [bgColor, setBgColor] = useState(APP_COLORS[0]);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    loadResources();
  }, [supabase]);

  async function loadResources() {
    if (!supabase) return;
    setLoading(true);
    const { data } = await supabase.from("user_resources").select("*").order("created_at", { ascending: true });
    if (data) setApps(data as ResourceApp[]);
    setLoading(false);
  }

  function resetForm() {
    setTitle("");
    setUrl("");
    setIconFile(null);
    setIconPreview("");
    setIconType("favicon");
    setSelectedEmoji(APP_EMOJIS[0]);
    setBgColor(APP_COLORS[0]);
    setEditingApp(null);
    setShowForm(false);
  }

  function openNewForm() {
    resetForm();
    setEditMode(false);
    setShowForm(true);
  }

  function startEditingApp(app: ResourceApp) {
    setEditingApp(app);
    setTitle(app.title);
    setUrl(app.url);
    setIconType(app.icon_type);
    setBgColor(app.bg_color || APP_COLORS[0]);
    setIconFile(null);
    if (app.icon_type === "emoji") {
      setSelectedEmoji(app.icon_value || APP_EMOJIS[0]);
      setIconPreview("");
    } else if (app.icon_type === "image") {
      setIconPreview(app.icon_value);
    } else {
      setIconPreview("");
    }
    setShowForm(true);
  }

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIconFile(file);
    setIconPreview(URL.createObjectURL(file));
    setIconType("image");
  }

  async function handleSaveResource(e: React.FormEvent) {
    e.preventDefault();
    const cleanUrl = normalizeUrl(url);
    if (!supabase || !title.trim() || !cleanUrl) return;
    setSaving(true);

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setSaving(false);
      return;
    }

    let finalIconValue = "";
    if (iconType === "favicon") {
      finalIconValue = getFaviconUrl(cleanUrl);
    } else if (iconType === "emoji") {
      finalIconValue = selectedEmoji;
    } else if (iconType === "image") {
      if (iconFile) {
        const ext = iconFile.name.split(".").pop() || "png";
        const path = `resources/${userData.user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("moodboards").upload(path, iconFile);
        if (!upErr) {
          const { data: pub } = supabase.storage.from("moodboards").getPublicUrl(path);
          finalIconValue = pub?.publicUrl || getFaviconUrl(cleanUrl);
        }
      } else if (editingApp?.icon_type === "image" && editingApp.icon_value) {
        finalIconValue = editingApp.icon_value;
      } else {
        finalIconValue = getFaviconUrl(cleanUrl);
      }
    }

    if (editingApp) {
      const { data: updated, error } = await supabase
        .from("user_resources")
        .update({
          title: title.trim(),
          url: cleanUrl,
          icon_type: iconType,
          icon_value: finalIconValue,
          bg_color: bgColor,
        })
        .eq("id", editingApp.id)
        .select()
        .single();

      if (error) {
        alert("Could not update resource: " + error.message);
        setSaving(false);
        return;
      }
      if (updated) setApps((prev) => prev.map((a) => (a.id === editingApp.id ? (updated as ResourceApp) : a)));
    } else {
      const { data: inserted, error } = await supabase
        .from("user_resources")
        .insert({
          user_id: userData.user.id,
          title: title.trim(),
          url: cleanUrl,
          icon_type: iconType,
          icon_value: finalIconValue,
          bg_color: bgColor,
        })
        .select()
        .single();

      if (error) {
        alert("Could not save resource: " + error.message);
        setSaving(false);
        return;
      }
      if (inserted) setApps((prev) => [...prev, inserted as ResourceApp]);
    }

    setSaving(false);
    resetForm();
  }

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    if (!supabase) return;
    setApps((prev) => prev.filter((a) => a.id !== id));
    if (editingApp?.id === id) resetForm();
    await supabase.from("user_resources").delete().eq("id", id);
  }

  const ImgTag = "img" as unknown as React.ElementType;
  return (
    <div className="min-h-screen p-5 sm:p-8 text-white max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/75">Quick Launchpad</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50 mt-1">My Resources</h1>
          <p className="text-xs text-cyan-100/70 mt-1">
            {editMode
              ? "Select any app below to edit its title, link URL, or icon."
              : "Your personal app gallery—click any icon to jump straight to your favorite tools and study links."}
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {apps.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (editMode) {
                  setEditMode(false);
                  resetForm();
                } else {
                  setShowForm(false);
                  setEditMode(true);
                }
              }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-medium shadow transition cursor-pointer ${
                editMode
                  ? "bg-amber-400/20 border-amber-300/50 text-amber-200"
                  : "bg-[#07262C]/80 hover:bg-white/10 border-cyan-200/20 text-cyan-100"
              }`}
            >
              {editMode ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5 text-cyan-300" />}
              {editMode ? "Done Editing" : "Edit Resources"}
            </button>
          )}

          <button
            type="button"
            onClick={() => (showForm && !editingApp ? resetForm() : openNewForm())}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-sky-50 text-[#183830] font-semibold text-xs font-medium shadow-lg transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Resource
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSaveResource} className="rounded-3xl bg-[#07262C]/85 backdrop-blur-xl border border-cyan-200/25 p-5 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-amber-50 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-300" />
              {editingApp ? `Edit "${editingApp.title}"` : "New Resource App"}
            </h2>
            <button type="button" onClick={resetForm} className="text-cyan-200/60 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-cyan-200/70 mb-1">App Title</label>
              <input
                type="text"
                placeholder="e.g., Notion, Google Drive, Canvas, Khan Academy..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full rounded-xl bg-white/5 border border-cyan-200/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-cyan-200/70 mb-1">Link URL</label>
              <input
                type="text"
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
                className="w-full rounded-xl bg-white/5 border border-cyan-200/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
              />
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <label className="block text-[11px] uppercase tracking-wider text-cyan-200/70">App Icon</label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIconType("favicon")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition cursor-pointer ${
                  iconType === "favicon"
                    ? "bg-cyan-400/20 border-cyan-300/45 text-amber-50 font-medium"
                    : "bg-white/5 border-white/10 text-cyan-200/75 hover:text-white"
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-cyan-300" />
                Auto Website Icon
              </button>

              <button
                type="button"
                onClick={() => setIconType("emoji")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition cursor-pointer ${
                  iconType === "emoji"
                    ? "bg-cyan-400/20 border-cyan-300/45 text-amber-50 font-medium"
                    : "bg-white/5 border-white/10 text-cyan-200/75 hover:text-white"
                }`}
              >
                <span>✨</span>
                Emoji Icon
              </button>

              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition cursor-pointer ${
                  iconType === "image"
                    ? "bg-cyan-400/20 border-cyan-300/45 text-amber-50 font-medium"
                    : "bg-white/5 border-white/10 text-cyan-200/75 hover:text-white"
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-cyan-300" />
                <span>{iconPreview ? "Change Uploaded Icon" : "Upload Custom Icon"}</span>
                <input type="file" accept="image/*" onChange={handleFilePick} className="hidden" />
              </label>
            </div>

            {iconType === "emoji" && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="flex flex-wrap gap-1.5 bg-white/5 border border-white/10 rounded-xl p-2">
                  {APP_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setSelectedEmoji(em)}
                      className={`w-8 h-8 rounded-lg text-base flex items-center justify-center transition cursor-pointer ${
                        selectedEmoji === em ? "bg-cyan-400/25 ring-1 ring-cyan-300 scale-105" : "hover:bg-white/10"
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl p-2">
                  {APP_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setBgColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-6 h-6 rounded-lg transition cursor-pointer ${
                        bgColor === c ? "ring-2 ring-white scale-110" : "opacity-80 hover:opacity-100"
                      }`} /> ))} </div> </div> )} {iconType === "image" && iconPreview && ( <div className="flex items-center gap-3 pt-1"> <ImgTag src={iconPreview} alt="Icon preview" className="w-12 h-12 rounded-2xl object-cover border border-cyan-200/30" /> <span className="text-xs text-cyan-200/75">Custom app icon ready</span> </div> )} </div> <div className="flex justify-end gap-2 pt-2 border-t border-white/10"> <button type="button" onClick={resetForm} className="px-4 py-2 rounded-xl text-xs text-cyan-200/70 hover: cursor-pointer"> Cancel </button> <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-white hover:bg-sky-50 disabled:opacity-50 text-xs font-semibold text-[#183830] shadow-lg cursor-pointer" > {saving ? "Saving..." : editingApp ? "Save Changes" : "Add to Gallery"} </button> </div> </form> )} {loading ? ( <div className="rounded-2xl bg-[#07262C]/75 border border-cyan-200/20 p-10 text-center text-xs text-cyan-200/60"> Loading your app gallery... </div> ) : apps.length === 0 ? ( <div className="rounded-3xl bg-[#07262C]/75 backdrop-blur-md border border-cyan-200/20 p-12 text-center space-y-2"> <FolderOpen className="w-8 h-8 text-cyan-300/60 mx-auto" /> <p className="text-sm font-medium text-amber-50">Your app gallery is empty</p> <p className="text-xs text-cyan-100/65">Click &ldquo;Add Resource&rdquo; above to add links with custom or automatic website icons.</p> </div> ) : ( <div className="rounded-3xl bg-[#07262C]/75 backdrop-blur-xl border border-cyan-200/20 p-6 sm:p-8 shadow-2xl"> <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-6"> {apps.map((app) => { const isBeingEdited = editingApp?.id === app.id; const liveIconSrc = app.icon_type === "favicon" ? getFaviconUrl(app.url) : app.icon_value; const tileInner = ( <> <button type="button" onClick={(e) => handleDelete(e, app.id)} title="Remove app" className={`absolute -top-1.5 right-2 sm:right-3 z-10 w-6 h-6 rounded-full bg-black/85 hover:bg-rose-500 border border-white/20 flex items-center justify-center text-white transition cursor-pointer shadow-lg ${
                      editMode ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>

                  {editMode && (
                    <span className="absolute -top-1.5 left-2 sm:left-3 z-10 w-6 h-6 rounded-full bg-amber-400 text-[#07262C] flex items-center justify-center shadow-lg">
                      <Edit3 className="w-3 h-3" />
                    </span>
                  )}

                  <div
                    style={{ backgroundColor: app.icon_type === "emoji" ? app.bg_color : "rgba(255,255,255,0.08)" }}
                    className={`w-20 h-20 rounded-[22px] border shadow-xl transition-all duration-200 flex items-center justify-center overflow-hidden backdrop-blur-md ${
                      isBeingEdited
                        ? "border-amber-300 ring-2 ring-amber-300/60 scale-105"
                        : editMode
                        ? "border-amber-200/50 group-hover:border-amber-300 group-hover:scale-105"
                        : "border-cyan-200/25 group-hover:border-amber-200/70 group-hover:shadow-[0_10px_28px_rgba(34,211,238,0.28)] group-hover:-translate-y-1.5 group-active:scale-95"
                    }`}
                  >
                    {app.icon_type === "emoji" ? (
                      <span className="text-3xl">{app.icon_value}</span>
                    ) : liveIconSrc ? (
                      <ImgTag
                        src={liveIconSrc}
                        alt={app.title}
                        className={app.icon_type === "image" ? "w-full h-full object-cover" : "w-11 h-11 object-contain rounded-xl"}
                      />
                    ) : (
                      <Globe className="w-9 h-9 text-cyan-200" />
                    )}
                  </div>

                  <span className="text-xs font-medium text-amber-50 text-center line-clamp-1 max-w-[96px] group-hover:text-cyan-200 transition">
                    {app.title}
                  </span>
                </>
              );

              return editMode ? (
                <div
                  key={app.id}
                  onClick={() => startEditingApp(app)}
                  className="relative flex flex-col items-center gap-2.5 group cursor-pointer select-none"
                >
                  {tileInner}
                </div>
              ) : (
                <a
                  key={app.id}
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative flex flex-col items-center gap-2.5 group cursor-pointer select-none"
                >
                  {tileInner}
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
