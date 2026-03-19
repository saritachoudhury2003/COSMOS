"use client";

import { useState, useRef, useEffect } from "react";
import { authClient } from "@/utils/auth-client";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import Link from "next/link";

const CosmosBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let animationFrameId: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize);
    resize();
    const stars = Array.from({ length: 400 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 1.5, speed: Math.random() * 0.05 + 0.01, opacity: Math.random(),
    }));
    const animate = () => {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      stars.forEach((star) => {
        ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
        ctx.beginPath(); ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2); ctx.fill();
        star.y += star.speed;
        if (star.y > canvas.height) star.y = 0;
      });
      animationFrameId = requestAnimationFrame(animate);
    };
    animate();
    return () => { cancelAnimationFrame(animationFrameId); window.removeEventListener("resize", resize); };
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

const TikiGreeting = () => (
  <div className="absolute left-1/2 -translate-x-1/2 pointer-events-none" style={{ top: "-45px" }}>
    <style>{`
      @keyframes tikiSequence { 0% { transform:translateY(60px);opacity:0; } 5% { transform:translateY(0);opacity:1; } 90% { transform:translateY(0);opacity:1; } 100% { transform:translateY(60px);opacity:0; } }
      @keyframes bubbleOne { 0%,10% { opacity:0;transform:scale(0.5); } 15%,45% { opacity:1;transform:scale(1); } 50%,100% { opacity:0;transform:scale(0.5); } }
      @keyframes bubbleTwo { 0%,55% { opacity:0;transform:scale(0.5); } 60%,85% { opacity:1;transform:scale(1); } 90%,100% { opacity:0;transform:scale(0.5); } }
      @keyframes alienBlink { 0%,90%,100% { transform:scaleY(1); } 95% { transform:scaleY(0.1); } }
      @keyframes shake { 0%,100% { transform:translateX(0); } 25% { transform:translateX(-5px); } 75% { transform:translateX(5px); } }
      .tiki-body { animation:tikiSequence 10s ease-in-out forwards; transform-origin:bottom center; }
      .bubble-intro { animation:bubbleOne 10s ease-in-out forwards; transform-origin:bottom left; }
      .bubble-welcome { animation:bubbleTwo 10s ease-in-out forwards; transform-origin:bottom left; }
      .alien-eye { animation:alienBlink 3s ease-in-out infinite; transform-origin:center; }
      .error-shake { animation:shake 0.2s ease-in-out 0s 2; }
    `}</style>
    <div className="bubble-intro absolute -left-20 bottom-full mb-2 px-5 py-2 bg-black/60 backdrop-blur-md border border-white/10 rounded-full text-white font-black text-[10px] uppercase tracking-widest whitespace-nowrap shadow-2xl">
      HI! MY NAME IS TIKI! 🛸
      <div className="absolute left-12 -bottom-1 w-2 h-2 bg-black/60 border-r border-b border-white/10 rotate-45" />
    </div>
    <div className="bubble-welcome absolute -left-20 bottom-full mb-2 px-5 py-2 bg-black/60 backdrop-blur-md border border-white/10 rounded-full text-white font-black text-[10px] uppercase tracking-widest whitespace-nowrap shadow-2xl">
      JOIN THE COSMOS! ✨
      <div className="absolute left-12 -bottom-1 w-2 h-2 bg-black/60 border-r border-b border-white/10 rotate-45" />
    </div>
    <div className="tiki-body">
      <svg width="32" height="32" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
        <path d="M9 10L11 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
        <path d="M19 10L17 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
        <circle cx="9" cy="9" r="2" fill="#4ADE80"/>
        <circle cx="19" cy="9" r="2" fill="#4ADE80"/>
        <circle cx="10" cy="17" r="3" fill="white"/>
        <circle cx="18" cy="17" r="3" fill="white"/>
        <circle cx="10" cy="17" r="1.5" fill="black" className="alien-eye"/>
        <circle cx="18" cy="17" r="1.5" fill="black" className="alien-eye"/>
        <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    </div>
  </div>
);

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isShaking, setIsShaking] = useState(false);
  const [loading, setLoading] = useState(false);

  const triggerShake = (msg: string) => {
    setError(msg); setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name || !email || !password) { triggerShake("Please fill out all terminal fields"); return; }
    setLoading(true);
    const { error } = await authClient.signUp.email({ name, email, password });
    setLoading(false);
    if (error) triggerShake(error.message ?? "Registration failed");
    else router.push("/");
  };

  const handleGoogleSignIn = async () => {
    await authClient.signIn.social({ provider: "google" });
  };

  return (
    <div className="h-screen bg-black flex items-center justify-center relative overflow-hidden font-sans">
      <CosmosBackground />
      <GlowingMoon />
      <DigitalSun />
      <div className={`z-20 w-full max-w-[400px] p-10 bg-black/40 border border-white/5 backdrop-blur-3xl rounded-[2.5rem] space-y-8 shadow-2xl relative transition-transform ${isShaking ? "error-shake" : ""}`}>
        <TikiGreeting />
        <div className="text-center space-y-1 relative z-10">
          <h2 className="text-5xl font-black tracking-tighter uppercase text-white leading-none">COSMOS</h2>
          <p className="text-[10px] text-cyan-400/80 uppercase tracking-[0.4em] font-bold">Register Orbit</p>
        </div>
        <form onSubmit={handleEmailSignUp} className="space-y-4 relative z-10" noValidate>
          <input type="text" placeholder="DISPLAY NAME" value={name} onChange={(e) => setName(e.target.value)}
            className={`w-full bg-white/5 border ${error && !name ? "border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.1)]" : "border-white/10"} rounded-xl py-4 px-6 text-[10px] font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 uppercase tracking-widest transition-all`} />
          <input type="email" placeholder="EMAIL ADDRESS" value={email} onChange={(e) => setEmail(e.target.value)}
            className={`w-full bg-white/5 border ${error && !email ? "border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.1)]" : "border-white/10"} rounded-xl py-4 px-6 text-[10px] font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 uppercase tracking-widest transition-all`} />
          <input type="password" placeholder="PASSWORD" value={password} onChange={(e) => setPassword(e.target.value)}
            className={`w-full bg-white/5 border ${error && !password ? "border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.1)]" : "border-white/10"} rounded-xl py-4 px-6 text-[10px] font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 uppercase tracking-widest transition-all`} />
          {error && <p className="text-[9px] font-black text-red-400 uppercase tracking-[0.2em] text-center animate-pulse">! {error}</p>}
          <button type="submit" disabled={loading} className="w-full py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50">
            {loading ? "Launching..." : "Create Account"}
          </button>
        </form>
        <div className="space-y-4 relative z-10 text-center">
          <div className="text-[9px] font-bold text-slate-600 uppercase tracking-widest py-2 border-b border-white/5 mb-4">OR REGISTER VIA</div>
          <button onClick={handleGoogleSignIn} className="w-full py-4 bg-white/5 border border-white/10 text-white rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-white/10 transition-all flex items-center justify-center gap-2">
            <LogIn size={14} /> Continue with Google
          </button>
        </div>
        <Link href="/sign-in" className="block w-full text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 hover:text-white transition-colors text-center relative z-10">
          Already a user? Access Cosmos
        </Link>
      </div>
    </div>
  );
}