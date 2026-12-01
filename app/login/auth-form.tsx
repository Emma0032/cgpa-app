"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthForm({ initialMode }: { initialMode: "in" | "up" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"in" | "up">(initialMode);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"error" | "success">("error");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/dashboard");
        return;
      }

      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (data.session) {
        router.replace("/dashboard");
        return;
      }
      setMessageTone("success");
      setMessage("Your account is ready. Check your inbox to confirm your email, then sign in.");
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark"><span className="auth-star">✳</span></span>
          <span>stride</span>
        </Link>
        <div className="auth-story-content">
          <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
          <h1>Progress looks<br />good on you.</h1>
          <p>Keep your academic journey in one calm, clear place. Every course, every credit, every small win.</p>
          <div className="auth-quote">
            <span className="quote-stars">✳ &nbsp; ✳ &nbsp; ✳</span>
            <span>One semester at a time.</span>
          </div>
        </div>
        <div className="auth-story-orbit auth-orbit-one" />
        <div className="auth-story-orbit auth-orbit-two" />
        <div className="auth-story-footer">A little more clarity for the road ahead.</div>
      </section>

      <section className="auth-form-side">
        <div className="auth-mobile-brand">
          <span className="brand-mark"><span className="auth-star">✳</span></span>
          <span>stride</span>
        </div>
        <div className="auth-card">
          <p className="eyebrow">{mode === "in" ? "WELCOME BACK" : "MAKE IT YOURS"}</p>
          <h2>{mode === "in" ? "Pick up where you left off." : "Start your study story."}</h2>
          <p className="auth-subtitle">
            {mode === "in"
              ? "Sign in to see how far you’ve come."
              : "Create an account to keep your progress close."}
          </p>

          <form className="auth-form" onSubmit={(event) => void submit(event)}>
            <label className="form-field">
              <span>Email address</span>
              <input
                autoComplete="email"
                autoFocus
                required
                type="email"
                placeholder="you@university.edu"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="form-field">
              <span>Password</span>
              <input
                autoComplete={mode === "in" ? "current-password" : "new-password"}
                minLength={6}
                required
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {message && (
              <p className={`auth-message auth-message-${messageTone}`} role={messageTone === "error" ? "alert" : "status"}>
                {message}
              </p>
            )}
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>
              {busy ? "One moment…" : mode === "in" ? "Sign in to Stride" : "Create my account"}
              {!busy && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <div className="auth-switch">
            <span>{mode === "in" ? "New to Stride?" : "Already have an account?"}</span>
            <button
              type="button"
              onClick={() => {
                setMode(mode === "in" ? "up" : "in");
                setMessage("");
              }}
            >
              {mode === "in" ? "Create an account" : "Sign in"}
            </button>
          </div>
          <p className="auth-privacy">Your academic record stays yours. Always.</p>
        </div>
      </section>
    </main>
  );
}
