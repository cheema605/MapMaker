"use client";

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Compass, ArrowLeft, Loader2, Eye, EyeOff, Mail, Lock, AlertCircle } from "lucide-react";
import Link from "next/link";

function SignInContent() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) { setError("Please fill in all fields."); return; }
    setLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/auth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Login failed");
      login(data.access_token, data.email, data.is_admin);
      router.push(data.is_admin ? "/admin" : "/dashboard");
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-accent/30 border-r border-border relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px]" />
        </div>
        <div className="absolute inset-0 pointer-events-none opacity-[0.03]" style={{ backgroundImage: `linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)`, backgroundSize: "40px 40px" }} />

        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Compass className="size-5" />
            </span>
            <span className="text-xl font-semibold tracking-tight">Meridian</span>
          </Link>
        </div>

        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 px-3 py-1.5 rounded-full">
            <span className="size-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[11px] text-primary font-semibold uppercase tracking-wider">Custom Map Posters</span>
          </div>
          <h1 className="font-serif text-5xl tracking-tight leading-tight">
            Welcome<br />back.
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed max-w-sm">
            Sign in to access your saved designs, track orders, and create new custom map posters.
          </p>
          <div className="flex gap-8 pt-4">
            {[["22+", "Map styles"], ["10+", "Frame options"], ["30-day", "Returns"]].map(([val, label]) => (
              <div key={label}>
                <p className="font-serif text-2xl font-bold">{val}</p>
                <p className="text-xs text-muted-foreground font-semibold mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-xs text-muted-foreground/50 font-semibold uppercase tracking-widest">&copy; {new Date().getFullYear()} Meridian Maps</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-[400px] space-y-8">
          {/* Mobile branding */}
          <div className="flex items-center justify-between lg:hidden">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Compass className="size-4" />
              </span>
              <span className="font-semibold tracking-tight">Meridian</span>
            </Link>
            <Link href="/" className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground transition-colors">
              <ArrowLeft className="size-3.5" />
              Home
            </Link>
          </div>

          <div>
            <h2 className="font-serif text-3xl tracking-tight">Sign in</h2>
            <p className="text-muted-foreground text-sm mt-1.5">Welcome back — sign in to your account.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-card text-sm font-medium placeholder-muted-foreground/50 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-border bg-card text-sm font-medium placeholder-muted-foreground/50 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
                <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                  {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            <div className="text-right">
              <Link href="/sign-in/forgot-password" className="text-xs text-muted-foreground hover:text-foreground transition-colors font-semibold">
                Forgot your password?
              </Link>
            </div>

            <button type="submit" disabled={loading} className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer">
              {loading ? <Loader2 className="size-4 animate-spin" /> : "Sign in"}
            </button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link href="/sign-up" className="text-foreground font-semibold hover:underline underline-offset-4">
              Sign up
            </Link>
          </p>

          <div className="hidden lg:flex justify-center">
            <Link href="/" className="text-xs text-muted-foreground/60 flex items-center gap-1 hover:text-muted-foreground transition-colors">
              <ArrowLeft className="size-3" />
              Back to Meridian
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="size-8 animate-spin text-primary" /></div>}>
      <SignInContent />
    </Suspense>
  );
}
