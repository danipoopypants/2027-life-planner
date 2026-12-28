"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/supabase/client";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";

export default function LoginPage() {
  const supabase = useSupabaseClient();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setInfoMsg("");
    setLoading(true);

    if (!supabase) {
      setError("Authentication service is not ready yet.");
      setLoading(false);
      return;
    }

    if (mode === "forgot") {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/settings`,
      });
      setLoading(false);
      if (resetErr) {
        setError(resetErr.message || "Could not send reset email.");
        return;
      }
      setInfoMsg("Password reset link sent! Check your email inbox.");
      setMode("signin");
      return;
    }

    if (mode === "signin") {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (err) {
        setError(err.message || "Sign in failed. Please try again.");
        return;
      }
      router.push("/dashboard");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      setLoading(false);
      return;
    }

    const { data, error: signUpErr } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: displayName.trim() || "Dani",
        },
      },
    });

    setLoading(false);
    if (signUpErr) {
      setError(signUpErr.message || "Could not create account. Please try again.");
      return;
    }

    if (data.session) {
      router.push("/dashboard");
    } else {
      setInfoMsg("Account created! Check your inbox to confirm your email, then sign in.");
      setMode("signin");
    }
  }
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#06242B] px-4 text-white">
      <video
        src="/moodboard/koi-pond-loop.mp4"
        autoPlay
        loop
        muted
        playsInline
        className="fixed inset-0 w-full h-full object-cover opacity-85 pointer-events-none z-0"
      />
      <div className="fixed inset-0 bg-gradient-to-t from-[#062329]/45 via-transparent to-[#062329]/25 pointer-events-none z-0" />

      <div
        style={{
          background: "linear-gradient(135deg, rgba(235, 248, 255, 0.22) 0%, rgba(186, 230, 253, 0.13) 100%)",
        }}
        className="relative z-10 w-full max-w-md rounded-3xl border border-cyan-100/35 backdrop-blur-2xl p-8 sm:p-10 shadow-2xl space-y-6"
      >
        <div className="space-y-1.5 text-center">
          <h1 className="text-2xl sm:text-3xl font-semibold text-amber-50">
            {mode === "signin"
              ? "Welcome Back"
              : mode === "signup"
              ? "Create Account"
              : "Reset Password"}
          </h1>
          <p className="text-xs text-cyan-100/75">
            {mode === "signin"
              ? "Sign in to your koi pond workspace."
              : mode === "signup"
              ? "Set up your personal koi pond workspace."
              : "Enter your email to receive a password reset link."}
          </p>
        </div>

        {mode !== "forgot" && (
          <div className="grid grid-cols-2 gap-1.5 rounded-full bg-white/10 border border-cyan-100/20 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError("");
                setInfoMsg("");
              }}
              className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                mode === "signin" ? "bg-white text-[#183830] shadow" : "text-cyan-100/80 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError("");
                setInfoMsg("");
              }}
              className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                mode === "signup" ? "bg-white text-[#183830] shadow" : "text-cyan-100/80 hover:text-white"
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="space-y-1.5">
              <label htmlFor="displayName" className="block text-xs uppercase tracking-wider text-cyan-100/80">
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                placeholder="e.g., Dani"
                required
                className="flex w-full rounded-xl border border-cyan-100/25 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-cyan-100/40 outline-none focus:border-white transition-colors"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-xs uppercase tracking-wider text-cyan-100/80">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              className="flex w-full rounded-xl border border-cyan-100/25 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-cyan-100/40 outline-none focus:border-white transition-colors"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          {mode !== "forgot" && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs uppercase tracking-wider text-cyan-100/80">
                  Password
                </label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError("");
                      setInfoMsg("");
                    }}
                    className="text-[11px] text-cyan-200 hover:text-white underline underline-offset-2 transition cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="password"
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                placeholder={mode === "signup" ? "Min. 6 characters" : "••••••••"}
                required
                className="flex w-full rounded-xl border border-cyan-100/25 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-cyan-100/40 outline-none focus:border-white transition-colors"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/20 px-3.5 py-2.5 text-xs text-rose-100 flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-2.5 text-xs text-emerald-100 flex items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white hover:bg-sky-50 px-4 py-3 text-sm font-semibold text-[#183830] shadow-xl disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer mt-2"
          >
            <span>
              {loading
                ? mode === "signin"
                  ? "Signing in…"
                  : mode === "signup"
                  ? "Creating account…"
                  : "Sending reset link…"
                : mode === "signin"
                ? "Sign In"
                : mode === "signup"
                ? "Create Account"
                : "Send Reset Link"}
            </span>
            <ArrowRight size={16} className="text-[#183830]" />
          </button>

          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError("");
                setInfoMsg("");
              }}
              className="w-full text-center text-xs text-cyan-200/80 hover:text-white pt-1 cursor-pointer"
            >
              ← Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
