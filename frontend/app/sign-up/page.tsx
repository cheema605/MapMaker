"use client";

import { useState, Suspense } from "react";
import { Compass, ArrowLeft, Loader2, Eye, EyeOff, Mail, Lock, CheckCircle, AlertCircle } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

function SignUpContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) { setError("Please fill in all fields."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }

    setLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Registration failed");
      setSuccess(true);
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
          <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-primary/5 rounded-full blur-[80px]" />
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
            Turn any place<br />into a poster.
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed max-w-sm">
            Design premium custom map posters for any city in the world. Choose your style, frame, and have it shipped to your door.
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

          {!success ? (
            <>
              <div>
                <h2 className="font-serif text-3xl tracking-tight">Create an account</h2>
                <p className="text-muted-foreground text-sm mt-1.5">Start designing your custom map poster today.</p>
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
                      placeholder="Min. 8 characters"
                      required
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-border bg-card text-sm font-medium placeholder-muted-foreground/50 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                    />
                    <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Confirm password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <input
                      type={showPwd ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className={cn(
                        "w-full pl-9 pr-4 py-2.5 rounded-xl border bg-card text-sm font-medium placeholder-muted-foreground/50 outline-none focus:ring-2 transition-all",
                        confirmPassword && confirmPassword !== password
                          ? "border-destructive focus:border-destructive focus:ring-destructive/20"
                          : "border-border focus:border-primary focus:ring-primary/20"
                      )}
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                    <AlertCircle className="size-4 shrink-0 mt-0.5" />
                    {error}
                  </div>
                )}

                <button type="submit" disabled={loading} className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer">
                  {loading ? <Loader2 className="size-4 animate-spin" /> : "Create account"}
                </button>

                <p className="text-[11px] text-center text-muted-foreground leading-relaxed">
                  By signing up you agree to our{" "}
                  <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">Terms</Link>
                  {" "}and{" "}
                  <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">Privacy Policy</Link>.
                </p>
              </form>

              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link href="/sign-in" className="text-foreground font-semibold hover:underline underline-offset-4">
                  Sign in
                </Link>
              </p>
            </>
          ) : (
            /* Success state */
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                <div className="size-20 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                  <CheckCircle className="size-10 text-green-500" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="font-serif text-3xl tracking-tight">Check your inbox</h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  We&apos;ve sent a verification link to <span className="text-foreground font-semibold">{email}</span>.
                  Click the link to activate your account.
                </p>
              </div>
              <Link
                href="/sign-in"
                className="block w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold rounded-xl transition-all text-center"
              >
                Back to sign in
              </Link>
              <p className="text-xs text-muted-foreground/60">Didn&apos;t receive it? Check your spam folder.</p>
            </div>
          )}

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

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="size-8 animate-spin text-primary" /></div>}>
      <SignUpContent />
    </Suspense>
  );
}
