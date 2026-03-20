/**
 * app/dashboard/analyze/page.tsx — v3
 * Routes to explain page first, proper cyan glow on hover
 */
"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import apiClient from "@/lib/api-client";

const CosmosBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d")!; let raf: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize); resize();
    const stars = Array.from({ length: 300 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 1.3, speed: Math.random() * 0.03 + 0.005, opacity: Math.random(),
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

const TikiSays = ({ msg }: { msg: string }) => (
  <div className="flex items-center gap-3 justify-center mb-6">
    <style>{`@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}} @keyframes blink{0%,90%,100%{transform:scaleY(1)}95%{transform:scaleY(0.1)}} .bob{animation:bob 2s ease-in-out infinite} .blink{animation:blink 3s ease-in-out infinite;transform-origin:center}`}</style>
    <div className="bob flex-shrink-0">
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
        <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
        <path d="M9 10L11 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
        <path d="M19 10L17 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
        <circle cx="9" cy="9" r="2" fill="#4ADE80"/><circle cx="19" cy="9" r="2" fill="#4ADE80"/>
        <circle cx="10" cy="17" r="3" fill="white"/><circle cx="18" cy="17" r="3" fill="white"/>
        <circle cx="10" cy="17" r="1.5" fill="black" className="blink"/>
        <circle cx="18" cy="17" r="1.5" fill="black" className="blink"/>
        <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    </div>
    <div className="relative">
      <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0"
        style={{ borderTop:"5px solid transparent", borderBottom:"5px solid transparent", borderRight:"7px solid rgba(255,255,255,0.08)" }}/>
      <div className="px-4 py-2 rounded-2xl border border-white/10 backdrop-blur-md" style={{ background:"rgba(255,255,255,0.04)" }}>
        <p className="text-[9px] font-black uppercase tracking-widest text-slate-300">{msg}</p>
      </div>
    </div>
  </div>
);

const ACTIONS = [
  {
    id: "clean",
    emoji: "🧹",
    title: "Data Cleaning",
    short: "Fix messy data automatically",
    glowColor: "rgba(16,185,129,0.12)",   // green
    borderHover: "rgba(16,185,129,0.3)",
    points: ["Remove duplicates & empty rows","Fill null values smartly","Standardize column names","Fix wrong data types","Remove outliers"],
  },
  {
    id: "visualize",
    emoji: "📊",
    title: "Data Visualization",
    short: "Explore your data visually",
    glowColor: "rgba(6,182,212,0.12)",    // cyan
    borderHover: "rgba(6,182,212,0.3)",
    points: ["Summary stats (min/max/mean)","Histogram distributions","Correlation matrix","Value counts for categories","Top correlated pairs"],
  },
  {
    id: "engineer",
    emoji: "⚙️",
    title: "Feature Engineering",
    short: "Create powerful new features",
    glowColor: "rgba(245,158,11,0.12)",   // amber
    borderHover: "rgba(245,158,11,0.3)",
    points: ["Ratio between columns","Log transform skewed data","Row-level aggregations","Missing value flags","Interaction terms"],
  },
];

export default function AnalyzePage() {
  const router   = useRouter();
  const params   = useSearchParams();
  const fileId   = params.get("file_id") || "";
  const fileName = params.get("file_name") || "your file";
  const { signOut } = useAuth();

  const [analyzing, setAnalyzing]     = useState(true);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [dataInfo, setDataInfo]       = useState<any>(null);
  const [error, setError]             = useState("");
  const [hovered, setHovered]         = useState<string | null>(null);

  useEffect(() => {
    if (!fileId) { router.push("/dashboard"); return; }
    apiClient.post("/analyze", { file_id: fileId })
      .then(res => { setSuggestions(res.data.suggestions || []); setDataInfo(res.data); })
      .catch(err => setError(err.message ?? "Analysis failed"))
      .finally(() => setAnalyzing(false));
  }, [fileId]);

  // ── Routes to EXPLAIN page first, then process ───────────────────────────
  const handleChoose = (actionId: string) => {
    router.push(`/dashboard/explain/${actionId}?file_id=${fileId}&file_name=${encodeURIComponent(fileName)}`);
  };

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-6 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push("/dashboard")}
            className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">← Back</button>
          <span className="text-slate-700">|</span>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 max-w-[150px] truncate">📄 {fileName}</span>
        </div>
        <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Logout</button>
      </header>

      <main className="relative z-20 max-w-5xl mx-auto px-4 md:px-6 py-10">
        <div className="text-center mb-6">
          <p className="text-[9px] font-black uppercase tracking-[0.5em] text-cyan-400/60 mb-2">Step 2 of 3</p>
          <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-white mb-4">
            What do you want to do?
          </h1>
          {analyzing ? (
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 animate-pulse">Scanning your dataset...</p>
          ) : dataInfo && (
            <div className="flex items-center justify-center gap-8">
              {[{ label:"Rows", val:dataInfo.rows },{ label:"Columns", val:dataInfo.columns },{ label:"Nulls", val:dataInfo.total_nulls }].map(s => (
                <div key={s.label} className="text-center">
                  <div className="text-white font-black text-2xl">{s.val}</div>
                  <div className="text-[8px] text-slate-600 uppercase tracking-widest">{s.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {!analyzing && <TikiSays msg={suggestions.length > 0 ? `Tap a card to learn what it does first!` : "Pick what you want to do with your data!"} />}

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl mb-6 max-w-xl mx-auto text-center">
            <p className="text-[9px] font-black text-red-400 uppercase tracking-widest">⚠ {error}</p>
          </div>
        )}

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ACTIONS.map(action => {
            const recommended = suggestions.includes(action.id);
            const isHov = hovered === action.id;
            return (
              <button key={action.id}
                onClick={() => handleChoose(action.id)}
                onMouseEnter={() => setHovered(action.id)}
                onMouseLeave={() => setHovered(null)}
                className="relative text-left rounded-2xl transition-all duration-300 group overflow-hidden"
                style={{
                  background: isHov ? action.glowColor : "rgba(255,255,255,0.03)",
                  border: `1px solid ${isHov ? action.borderHover : "rgba(255,255,255,0.07)"}`,
                  backdropFilter: "blur(20px)",
                  // ← THIS is the glow — same technique as landing page
                  boxShadow: isHov
                    ? `0 0 40px ${action.glowColor}, 0 8px 30px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)`
                    : "0 4px 20px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.04)",
                }}>

                {/* Top shine line */}
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

                {/* Radial glow from top on hover */}
                {isHov && (
                  <div className="absolute top-0 left-0 right-0 h-32 pointer-events-none"
                    style={{ background: `radial-gradient(ellipse at 50% 0%, ${action.glowColor} 0%, transparent 70%)` }} />
                )}

                {recommended && (
                  <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full border border-white/10 bg-white/5">
                    <span className="text-[7px] font-black uppercase tracking-widest text-slate-400">✦ Recommended</span>
                  </div>
                )}

                <div className="p-6 relative">
                  <div className="text-3xl mb-4">{action.emoji}</div>
                  <h2 className="font-black uppercase tracking-widest text-[12px] text-white mb-1">{action.title}</h2>
                  <p className="text-[10px] text-slate-500 mb-5 leading-relaxed">{action.short}</p>
                  <div className="space-y-2">
                    {action.points.map(p => (
                      <div key={p} className="flex items-center gap-2">
                        <div className="w-1 h-1 rounded-full bg-white/25 flex-shrink-0" />
                        <span className="text-[9px] text-slate-500 uppercase tracking-widest">{p}</span>
                      </div>
                    ))}
                  </div>
                  {/* "Learn more + Select" hint */}
                  <div className="mt-6 flex items-center gap-2">
                    <span className={`text-[9px] font-black uppercase tracking-widest transition-colors ${isHov ? "text-white" : "text-slate-500"}`}>
                      Learn More →
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-center text-[9px] text-slate-700 uppercase tracking-widest mt-6">
          Click any card to learn what it does before running it
        </p>
      </main>
    </div>
  );
}