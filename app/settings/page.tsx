"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/supabase/client";
import { Calendar, Check, Fish, KeyRound, LogOut, Mail, RotateCcw, User } from "lucide-react";
import { DEFAULT_KOI_THEME, saveKoiTheme } from "@/lib/koiTheme";

export default function SettingsPage() {
  const supabase = useSupabaseClient();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [passMsg, setPassMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [koiResetDone, setKoiResetDone] = useState(false);
  const [weekStart, setWeekStart] = useState<number>(0);

  useEffect(() => {
    const saved = window.localStorage.getItem("planner2027_week_start");
    if (saved !== null) setWeekStart(Number(saved));
  }, []);

  function handleSelectWeekStart(day: number) {
    setWeekStart(day);
    window.localStorage.setItem("planner2027_week_start", String(day));
    window.dispatchEvent(new CustomEvent("weekstart:updated", { detail: day }));
  }

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setEmail(data.user.email || "");
        const metaName =
          (data.user.user_metadata?.full_name as string) ||
          (data.user.user_metadata?.name as string) ||
          "";
        setDisplayName(metaName);
      }
    });
  }, [supabase]);

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !displayName.trim()) return;
    setSavingName(true);
    setNameSaved(false);
    await supabase.auth.updateUser({ data: { full_name: displayName.trim() } });
    window.dispatchEvent(new CustomEvent("profile:updated", { detail: displayName.trim() }));
    setSavingName(false);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2500);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassMsg(null);
    if (!supabase) return;
    if (newPassword.length < 6) {
      setPassMsg({ type: "err", text: "Password must be at least 6 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassMsg({ type: "err", text: "Passwords do not match." });
      return;
    }
    setSavingPass(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPass(false);
    if (error) {
      setPassMsg({ type: "err", text: error.message });
    } else {
      setPassMsg({ type: "ok", text: "Password updated successfully!" });
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.push("/login");
  }
  return (
    <div className="min-h-screen p-5 sm:p-8 text-white max-w-4xl space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/75">Account &amp; Security</p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50 mt-1">Settings</h1>
        <p className="text-xs text-cyan-100/70 mt-1">Manage your profile details, password, and pond preferences.</p>
      </div>

      {/* Account Details Card */}
      <section className="rounded-3xl bg-[#07262C]/80 backdrop-blur-xl border border-cyan-200/20 p-6 shadow-2xl space-y-5">
        <div className="flex items-center gap-3 border-b border-white/10 pb-3">
          <div className="w-9 h-9 rounded-2xl bg-white/10 border border-cyan-100/25 flex items-center justify-center text-cyan-100">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-amber-50">Account Profile</h2>
            <p className="text-[11px] text-cyan-200/65">Your signed-in account credentials and display name.</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-1">
          <p className="text-[10px] uppercase tracking-wider text-cyan-200/65 flex items-center gap-1.5">
            <Mail className="w-3 h-3" /> Email Address
          </p>
          <p className="text-xs font-medium text-amber-50 truncate">{email || "Loading..."}</p>
        </div>

        <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end pt-1">
          <div className="flex-1">
            <label className="block text-[11px] uppercase tracking-wider text-cyan-200/70 mb-1">Display Name</label>
            <input
              type="text"
              placeholder="e.g., Dani"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl bg-white/5 border border-cyan-200/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
            />
          </div>
          <button
            type="submit"
            disabled={savingName}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-white hover:bg-sky-50 text-[#183830] text-xs font-semibold shadow cursor-pointer"
          >
            {nameSaved && <Check className="w-3.5 h-3.5 text-[#183830]" />}
            <span>{savingName ? "Saving..." : nameSaved ? "Saved" : "Save Profile"}</span>
          </button>
        </form>
      </section>

      {/* Security / Change Password Card */}
      <section className="rounded-3xl bg-[#07262C]/80 backdrop-blur-xl border border-cyan-200/20 p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-3 border-b border-white/10 pb-3">
          <div className="w-9 h-9 rounded-2xl bg-white/10 border border-cyan-100/25 flex items-center justify-center text-cyan-100">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-amber-50">Change Password</h2>
            <p className="text-[11px] text-cyan-200/65">Update your account password anytime.</p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-[11px] uppercase tracking-wider text-cyan-200/70 mb-1">New Password</label>
            <input
              type="password"
              placeholder="Min. 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              className="w-full rounded-xl bg-white/5 border border-cyan-200/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-[11px] uppercase tracking-wider text-cyan-200/70 mb-1">Confirm Password</label>
            <input
              type="password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full rounded-xl bg-white/5 border border-cyan-200/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-200/35 focus:outline-none focus:border-cyan-300"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingPass}
              className="w-full py-2 px-3 rounded-xl bg-white hover:bg-sky-50 text-[#183830] text-xs font-semibold shadow cursor-pointer"
            >
              {savingPass ? "Updating..." : "Update"}
            </button>
          </div>
        </form>

        {passMsg && (
          <p className={`text-xs ${passMsg.type === "ok" ? "text-emerald-300" : "text-rose-300"}`}>
            {passMsg.text}
          </p>
        )}
      </section>

      {/* Calendar & Tracker Week Start Preference */}
      <section className="rounded-3xl bg-[#07262C]/80 backdrop-blur-xl border border-cyan-200/20 p-6 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-white/10 border border-cyan-100/25 flex items-center justify-center text-cyan-100">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-amber-50">Start of Week</h2>
            <p className="text-[11px] text-cyan-200/65">Choose which day begins your 7-day calorie &amp; weekly history.</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-white/10 border border-cyan-100/20 p-1 self-start sm:self-auto">
          {[
            { label: "Sunday", val: 0 },
            { label: "Monday", val: 1 },
            { label: "Saturday", val: 6 },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => handleSelectWeekStart(opt.val)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                weekStart === opt.val
                  ? "bg-white text-[#183830] shadow"
                  : "text-cyan-100/80 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Pond Reset & Session Actions */}
      <section className="rounded-3xl bg-[#07262C]/80 backdrop-blur-xl border border-cyan-200/20 p-6 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-white/10 border border-cyan-100/25 flex items-center justify-center text-cyan-100">
            <Fish className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-amber-50">Pond Theme &amp; Session</h2>
            <p className="text-[11px] text-cyan-200/65">Reset your koi fish colours or sign out of your account.</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              saveKoiTheme(DEFAULT_KOI_THEME);
              setKoiResetDone(true);
              setTimeout(() => setKoiResetDone(false), 2000);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-cyan-100 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{koiResetDone ? "Koi Reset!" : "Reset Koi Colours"}</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-sky-50 text-[#183830] text-xs font-semibold shadow transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-[#183830]" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>
    </div>
  );
}
