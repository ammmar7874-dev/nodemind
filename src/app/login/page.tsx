"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  const signIn = (em: string, pw: string) => {
    if (em.trim().toLowerCase() === "demo@nodemind.app" && pw === "demo1234") {
      localStorage.setItem("nodemind-auth", em.trim().toLowerCase());
      router.push("/app");
    } else {
      setErr("That combination isn't on the bench. Use the demo login below — it's free and instant.");
    }
  };

  return (
    <main className="login-wrap">
      <div className="login-card reveal">
        <Link href="/" className="logo"><img src="/logo.png" alt="" width={38} height={38} /><span>NodeMind<small>SIGNAL LAB FOR AI WORKFLOWS</small></span></Link>
        <h1>Back to the bench.</h1>
        <p className="sub">Your circuits, wires and run history are autosaved in this browser. Sign in — the live signals are already warm.</p>
        <form onSubmit={(e) => { e.preventDefault(); signIn(email, password); }}>
          {err && <div className="login-err">{err}</div>}
          <div>
            <label className="flabel" htmlFor="email">Email</label>
            <input id="email" className="field" type="email" autoComplete="email" placeholder="you@studio.dev"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="flabel" htmlFor="password">Password</label>
            <input id="password" className="field" type="password" autoComplete="current-password" placeholder="••••••••"
              value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn btn-blue" type="submit" style={{ justifyContent: "center" }}>Open the signal bench →</button>
        </form>
        <div className="demo-box">
          <b>Demo login</b> — <span className="mono">demo@nodemind.app</span> / <span className="mono">demo1234</span>
          <br />
          <button onClick={() => { setEmail("demo@nodemind.app"); setPassword("demo1234"); signIn("demo@nodemind.app", "demo1234"); }}>
            Fill it in and go straight to the canvas
          </button>
        </div>
        <p className="hint" style={{ marginTop: 16 }}>No account, no card, no key required — weather, currency, Wikipedia and the LLM call real free APIs. Bring a Groq/Gemini key later for faster LLM nodes.</p>
      </div>
    </main>
  );
}
