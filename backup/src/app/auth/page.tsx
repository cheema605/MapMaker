"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ArrowLeft, Loader2, Star, Mail, Lock, Eye, EyeOff } from "lucide-react";
import Link from "next/link";

export default function AuthPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { 
      setError("Please fill in all fields."); 
      return; 
    }
    setLoading(true);
    setError(null);
    const url = `http://localhost:8000/api/auth/${mode === "login" ? "token" : "register"}`;
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || "Authentication failed");
      }
      const data = await response.json();
      login(data.access_token, data.email, data.is_admin);
      router.push(data.is_admin ? "/admin" : "/editor");
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background radial lighting */}
      <div className="absolute top-1/2 left-1/2 w-[600px] h-[600px] bg-indigo-600/[0.04] rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] bg-violet-600/[0.03] rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-[420px] space-y-6 anim-up">
        {/* Back navigation */}
        <Link href="/editor" className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-zinc-300 font-bold uppercase tracking-wider transition-colors mb-8 group">
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          Back to designer
        </Link>

        {/* Brand header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center shadow-lg shadow-indigo-500/5">
            <Star className="w-4.5 h-4.5 text-indigo-400 fill-indigo-400/10" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-white uppercase tracking-wider font-display">TerraInk Cloud</h1>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold mt-0.5">Design & mockups platform</p>
          </div>
        </div>

        {/* Interactive login glass container */}
        <div className="glass-panel rounded-3xl p-8 border border-white/[0.05]">
          {/* Mode Switch Tab slider */}
          <div className="flex gap-1.5 p-1 rounded-xl bg-white/[0.02] border border-white/[0.05] mb-6">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => { setMode(m); setError(null); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-300 ${
                  mode === m
                    ? "bg-white/[0.06] text-white shadow"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {m === "login" ? "Sign In" : "Register"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-red-500/5 border border-red-500/15 text-red-400 text-xs font-medium text-center anim-in">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Email Address</label>
              <div className="relative flex items-center">
                <Mail className="absolute left-3.5 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#121215] border border-white/[0.06] rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-zinc-600 outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 transition-all font-semibold"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-display">Password</label>
              <div className="relative flex items-center">
                <Lock className="absolute left-3.5 w-4 h-4 text-zinc-500" />
                <input
                  type={showPwd ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#121215] border border-white/[0.06] rounded-xl pl-10 pr-10 py-3 text-xs text-white placeholder-zinc-600 outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 transition-all font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-4 shadow-lg shadow-indigo-600/10 glow-btn"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === "login" ? "Sign In to account" : "Create new account"}
            </button>
          </form>
        </div>

        {/* Demo Credentials hint banner */}
        <div className="p-4 rounded-2xl bg-white/[0.01] border border-white/[0.04] text-center text-[10px] text-zinc-500 font-semibold leading-relaxed uppercase tracking-wider">
          Demo Admin Credentials: <br />
          <span className="text-zinc-300">admin@mapmaker.com</span> &nbsp;·&nbsp; <span className="text-zinc-300">adminpassword</span>
        </div>
      </div>
    </div>
  );
}
