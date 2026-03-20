/**
 * app/dashboard/analyze/page.tsx
 * After CSV upload — shows AI suggestions + 3 action cards
 */
"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import apiClient from "@/lib/api-client";
import { useRef } from "react";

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
    <div className="bob">
      <svg width="30" height="30" viewBox="0 0 28 28" fill="none">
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
    <div className="px-4 py-2 bg-black/60 border border-cyan-500/20 rounded-full backdrop-blur-md">
      <p className="text-[9px] font-black uppercase tracking-widest text-cyan-300">{msg}</p>
    </div>
  </div>
);

const ACTIONS = [
  {
    id: "clean",
    emoji: "🧹",
    title: "Data Cleaning",
    color: "from-green-500/20 to-green-500/5",
    border: "border-green-500/20 hover:border-green-500/50",
    tag: "text-green-400",
    desc: "Fix your messy data — remove duplicates, fill missing values, standardize column names and fix data types.",
    features: ["Remove duplicate rows", "Fill null values (mean/mode)", "Standardize column names", "Fix data types", "Strip whitespace", "Remove outliers", "Normalize numeric columns", "Encode categories"],
  },
  {
    id: "visualize",
    emoji: "📊",
    title: "Data Visualization",
    color: "from-blue-500/20 to-blue-500/5",
    border: "border-blue-500/20 hover:border-blue-500/50",
    tag: "text-blue-400",
    desc: "Explore your data visually — get summary stats, distributions, and correlation matrices ready for charts.",
    features: ["Summary statistics (min/max/mean/std)", "Histogram distributions", "Correlation matrix", "Categorical value counts", "Skewness analysis", "Null value heatmap", "Top correlated pairs"],
  },
  {
    id: "engineer",
    emoji: "⚙️",
    title: "Feature Engineering",
    color: "from-orange-500/20 to-orange-500/5",
    border: "border-orange-500/20 hover:border-orange-500/50",
    tag: "text-orange-400",
    desc: "Create powerful new features — ratios, log transforms, aggregations and missing value flags automatically.",
    features: ["Ratio between numeric columns", "Log transform skewed data", "Row-level aggregations (sum/mean)", "Missing value flag columns", "Polynomial features", "Interaction terms"],
  },
];

export default function AnalyzePage() {
  const router = useRouter();
  const params = useSearchParams();
  const fileId   = params.get("file_id") || "";
  const fileName = params.get("file_name") || "your file";
  const { signOut } = useAuth();

  const [analyzing, setAnalyzing]   = useState(true);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [dataInfo, setDataInfo]     = useState<any>(null);
  const [error, setError]           = useState("");

  useEffect(() => {
    if (!fileId) { router.push("/dashboard"); return; }
    apiClient.post("/analyze", { file_id: fileId })
      .then(res => { setSuggestions(res.data.suggestions || []); setDataInfo(res.data); })
      .catch(err => setError(err.message ?? "Analysis failed"))
      .finally(() => setAnalyzing(false));
  }, [fileId]);

  const handleChoose = (actionId: string) => {
    router.push(`/dashboard/process/${actionId}?file_id=${fileId}&file_name=${encodeURIComponent(fileName)}`);
  };

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-8 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push("/dashboard")}
            className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">← Dashboard</button>
          <span className="text-slate-700">|</span>
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Choose Action</span>
        </div>
        <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Logout</button>
      </header>

      <main className="relative z-20 max-w-5xl mx-auto px-6 py-10">

        {/* File info */}
        <div className="text-center mb-8">
          <p className="text-[9px] font-black uppercase tracking-[0.5em] text-cyan-400/60 mb-2">Step 2 of 3</p>
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter text-white mb-2">
            What do you want to do?
          </h1>
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full mt-2">
            <span className="text-lg">📄</span>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">{fileName}</span>
          </div>
        </div>

        {/* Dataset stats */}
        {analyzing ? (
          <TikiSays msg="Scanning your dataset... 🔍" />
        ) : dataInfo ? (
          <>
            <TikiSays msg={suggestions.length > 0 ? `I found ${suggestions.length} things you can do with this data!` : "Your data looks clean already!"} />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
              {[
                { label: "Rows",      val: dataInfo.rows },
                { label: "Columns",   val: dataInfo.columns },
                { label: "Null Values", val: dataInfo.total_nulls },
                { label: "Suggestions", val: suggestions.length },
              ].map(s => (
                <div key={s.label} className="text-center p-4 bg-white/3 border border-white/8 rounded-2xl">
                  <div className="text-white font-black text-2xl">{s.val}</div>
                  <div className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-6">
            <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">⚠ {error}</p>
          </div>
        )}

        {/* 3 Action cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ACTIONS.map(action => {
            const recommended = suggestions.includes(action.id);
            return (
              <button key={action.id} onClick={() => handleChoose(action.id)}
                className={`relative text-left p-6 bg-gradient-to-b ${action.color} border ${action.border} rounded-2xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] group`}>

                {recommended && (
                  <div className="absolute -top-2.5 left-4 px-3 py-0.5 bg-cyan-500 rounded-full">
                    <span className="text-[8px] font-black uppercase tracking-widest text-black">✦ Recommended</span>
                  </div>
                )}

                <div className="text-4xl mb-4">{action.emoji}</div>
                <h2 className={`font-black uppercase tracking-widest text-[13px] ${action.tag} mb-2`}>{action.title}</h2>
                <p className="text-[10px] text-slate-400 leading-relaxed mb-4">{action.desc}</p>

                <div className="space-y-1.5">
                  {action.features.map(f => (
                    <div key={f} className="flex items-center gap-2">
                      <span className={`text-[8px] ${action.tag}`}>✓</span>
                      <span className="text-[9px] text-slate-500 uppercase tracking-widest">{f}</span>
                    </div>
                  ))}
                </div>

                <div className={`mt-5 flex items-center gap-2 ${action.tag} font-black uppercase tracking-widest text-[9px] group-hover:gap-3 transition-all`}>
                  Select this <span>→</span>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}