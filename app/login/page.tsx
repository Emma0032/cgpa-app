"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  async function submit(mode: "in" | "up") {
    const { error } =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    if (error) return setMsg(error.message);
    router.replace("/");
  }

  return (
    <main className="mx-auto max-w-sm space-y-3 p-6">
      <h1 className="text-xl font-bold">CGPA Tracker</h1>
      <input className="w-full rounded border p-2" type="email" placeholder="Email"
        value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="w-full rounded border p-2" type="password" placeholder="Password (6+ chars)"
        value={password} onChange={(e) => setPassword(e.target.value)} />
      <div className="flex gap-2">
        <button className="flex-1 rounded border p-2" onClick={() => submit("in")}>Sign in</button>
        <button className="flex-1 rounded border p-2" onClick={() => submit("up")}>Sign up</button>
      </div>
      {msg && <p className="text-red-600">{msg}</p>}
    </main>
  );
}