"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Compass, CheckCircle, XCircle, Loader2 } from "lucide-react";

function VerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("No verification token found in this link. Please check your email and try again.");
      return;
    }

    fetch(`http://localhost:8000/api/auth/verify?token=${encodeURIComponent(token)}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (ok) {
          setStatus("success");
          setMessage(data.message || "Your email has been verified successfully!");
          // Redirect to login after 3 seconds
          setTimeout(() => router.push("/sign-in"), 3000);
        } else {
          setStatus("error");
          setMessage(data.detail || "Verification failed. The link may be expired or already used.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Could not reach the server. Please try again later.");
      });
  }, [token, router]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-[120px] opacity-20"
          style={{ background: status === "success" ? "rgba(34,197,94,0.3)" : status === "error" ? "rgba(239,68,68,0.3)" : "rgba(99,102,241,0.3)" }}
        />
      </div>

      <div className="relative z-10 w-full max-w-[420px] space-y-8 text-center">
        {/* Logo */}
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Compass className="size-5" />
          </span>
          <span className="text-xl font-semibold tracking-tight">Meridian</span>
        </Link>

        {/* Status card */}
        <div className="bg-card border border-border rounded-2xl p-8 shadow-xl shadow-black/10 space-y-5">
          {status === "loading" && (
            <>
              <div className="flex justify-center">
                <Loader2 className="size-12 animate-spin text-primary" />
              </div>
              <div>
                <h2 className="font-serif text-2xl tracking-tight">Verifying your email</h2>
                <p className="text-muted-foreground text-sm mt-2">Please wait a moment…</p>
              </div>
            </>
          )}

          {status === "success" && (
            <>
              <div className="flex justify-center">
                <div className="size-16 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                  <CheckCircle className="size-8 text-green-500" />
                </div>
              </div>
              <div>
                <h2 className="font-serif text-2xl tracking-tight">Email verified!</h2>
                <p className="text-muted-foreground text-sm mt-2 leading-relaxed">{message}</p>
                <p className="text-muted-foreground/60 text-xs mt-3">Redirecting you to sign in…</p>
              </div>
              <Link
                href="/sign-in"
                className="block w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold rounded-xl transition-all"
              >
                Sign in now
              </Link>
            </>
          )}

          {status === "error" && (
            <>
              <div className="flex justify-center">
                <div className="size-16 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center">
                  <XCircle className="size-8 text-destructive" />
                </div>
              </div>
              <div>
                <h2 className="font-serif text-2xl tracking-tight">Verification failed</h2>
                <p className="text-muted-foreground text-sm mt-2 leading-relaxed">{message}</p>
              </div>
              <Link
                href="/sign-in"
                className="block w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold rounded-xl transition-all"
              >
                Back to sign in
              </Link>
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground/50">
          Need help? Contact{" "}
          <a href="mailto:support@meridianmaps.io" className="text-muted-foreground hover:text-foreground transition-colors">
            support@meridianmaps.io
          </a>
        </p>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      }
    >
      <VerifyContent />
    </Suspense>
  );
}
