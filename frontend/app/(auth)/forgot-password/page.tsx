/**
 * app/(auth)/forgot-password/page.tsx
 */
"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import apiClient from "@/lib/api-client";

const CosmosBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d")!; let raf: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize); resize();
    const stars = Array.from({ length: 400 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 1.5, speed: Math.random() * 0.05 + 0.01, opacity: Math.random(),
    }));
    const draw = () => {
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      stars.forEach(s => {
        ctx.fillStyle = `rgba(255,255,255,${s.opacity})`; ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill();
        s.y += s.speed; if (s.y > canvas.height) s.y = 0;
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />;
};

const GlowingMoon = () => (
  <div className="fixed -top-[100px] -right-[100px] w-[500px] h-[500px] z-10 pointer-events-none">
    <div className="absolute inset-0 rounded-full bg-blue-400/10 blur-[100px] animate-pulse" />
    <div className="absolute inset-[100px] rounded-full bg-gradient-to-tr from-slate-900 via-slate-800 to-slate-400 shadow-[inset_-25px_25px_50px_rgba(255,255,255,0.1),0_0_40px_rgba(148,163,184,0.2)] border border-white/5" />
  </div>
);

const DigitalSun = () => (
  <div className="fixed -bottom-[150px] -left-[150px] w-[600px] h-[600px] z-10 pointer-events-none">
    <div className="absolute inset-0 rounded-full bg-orange-600/20 blur-[120px] animate-pulse" />
    <div className="absolute inset-[150px] rounded-full bg-gradient-to-bl from-yellow-300 via-orange-500 to-red-600 shadow-[0_0_80px_rgba(249,115,22,0.3)]" />
  </div>
);

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState("");
  const [sent, setSent]       = useState(false);
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email) { setError("Please enter your email address"); return; }
    setLoading(true);
    try {
      // Calls Flask /auth/forgot-password
      await apiClient.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err: any) {
      // Always show success even if email not found (security best practice)
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen bg-black flex items-center justify-center relative overflow-hidden font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      <div className="z-20 w-full max-w-[400px] p-10 bg-black/40 border border-white/5 backdrop-blur-3xl rounded-[2.5rem] space-y-8 shadow-2xl relative">

        {/* Tiki */}
        <div className="flex justify-center">
          <svg width="40" height="40" viewBox="0 0 28 28" fill="none">
            <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
            <path d="M9 10L11 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
            <path d="M19 10L17 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
            <circle cx="9" cy="9" r="2" fill="#4ADE80"/>
            <circle cx="19" cy="9" r="2" fill="#4ADE80"/>
            <circle cx="10" cy="17" r="3" fill="white"/>
            <circle cx="18" cy="17" r="3" fill="white"/>
            <circle cx="10" cy="17" r="1.5" fill="black"/>
            <circle cx="18" cy="17" r="1.5" fill="black"/>
            <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>

        <div className="text-center space-y-1">
          <h2 className="text-5xl font-black tracking-tighter uppercase text-white leading-none">COSMOS</h2>
          <p className="text-[10px] text-cyan-400/80 uppercase tracking-[0.4em] font-bold">
            {sent ? "Check Your Orbit 📬" : "Reset Access Code"}
          </p>
        </div>

        {sent ? (
          <div className="space-y-6 text-center">
            <div className="p-6 bg-green-500/10 border border-green-500/20 rounded-2xl">
              <p className="text-[11px] font-bold text-green-400 uppercase tracking-widest leading-relaxed">
                If that email exists in our galaxy,<br />
                a reset link is on its way! 🚀
              </p>
            </div>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest">
              Check your inbox and spam folder.
            </p>
            <Link href="/sign-in"
              className="block w-full py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] transition-all text-center">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <>
            <p className="text-[11px] text-slate-400 text-center leading-relaxed">
              No worries! Enter your email and Tiki will send you a link to reset your password.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <input
                type="email" placeholder="YOUR EMAIL ADDRESS" value={email}
                onChange={e => setEmail(e.target.value)}
                className={`w-full bg-white/5 border ${error ? "border-red-500/40" : "border-white/10"} rounded-xl py-4 px-6 text-[10px] font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 uppercase tracking-widest transition-all`}
              />
              {error && (
                <p className="text-[9px] font-black text-red-400 uppercase tracking-[0.2em] text-center animate-pulse">
                  ! {error}
                </p>
              )}
              <button type="submit" disabled={loading}
                className="w-full py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50">
                {loading ? "Sending..." : "Send Reset Link"}
              </button>
            </form>
          </>
        )}

        <div className="flex justify-between">
          <Link href="/sign-in"
            className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 hover:text-white transition-colors">
            ← Back to Sign In
          </Link>
          <Link href="/sign-up"
            className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 hover:text-white transition-colors">
            Register Orbit →
          </Link>
        </div>
      </div>
    </div>
  );
}