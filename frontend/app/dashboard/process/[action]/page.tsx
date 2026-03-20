/**
 * app/dashboard/process/[action]/page.tsx — v2
 * Glass finish option cards, user selects which options to run, then runs
 */
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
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

// ── All options per action ────────────────────────────────────────────────────
const ACTION_OPTIONS: Record<string, {
  emoji: string; title: string; tikMsg: string;
  options: { id: string; icon: string; label: string; desc: string; default: boolean }[];
}> = {
  clean: {
    emoji: "🧹", title: "Data Cleaning",
    tikMsg: "Select which cleaning operations to run on your data:",
    options: [
      { id: "remove_empty",   icon: "🗑️",  label: "Remove Empty Rows & Columns",  desc: "Drop rows and columns that are completely null",              default: true },
      { id: "remove_dupes",   icon: "👯",  label: "Remove Duplicate Rows",         desc: "Find and delete identical rows",                             default: true },
      { id: "standardize_cols",icon: "🔤", label: "Standardize Column Names",      desc: "Convert all column names to lowercase_snake_case",           default: true },
      { id: "strip_whitespace",icon: "✂️", label: "Strip Whitespace",              desc: "Remove leading/trailing spaces from all text values",        default: true },
      { id: "fix_types",      icon: "🔧",  label: "Fix Data Types",                desc: "Auto-convert columns that look like numbers or dates",       default: true },
      { id: "handle_nulls",   icon: "❓",  label: "Handle Null Values",            desc: "Numeric → mean/median, Text → mode, Dates → forward fill",  default: true },
      { id: "remove_outliers",icon: "📉",  label: "Remove Outliers (IQR)",         desc: "Cap extreme values using 3×IQR method",                     default: false },
      { id: "normalize",      icon: "📏",  label: "Normalize Numeric Columns",     desc: "Add Z-score scaled version of every numeric column",        default: false },
      { id: "encode_cats",    icon: "🏷️",  label: "Encode Categorical Columns",    desc: "Convert text categories to numbers for ML readiness",       default: false },
      { id: "fix_negatives",  icon: "➕",  label: "Fix Negative Values",           desc: "Auto-fix columns like age/price that shouldn't be negative", default: false },
      { id: "drop_low_var",   icon: "⚡",  label: "Drop Zero-Variance Columns",    desc: "Remove columns where every value is the same",              default: false },
    ],
  },
  visualize: {
    emoji: "📊", title: "Data Visualization",
    tikMsg: "Select which visualizations to generate:",
    options: [
      { id: "overview",       icon: "📋",  label: "Dataset Overview",          desc: "Rows, columns, null counts, duplicate count",                default: true },
      { id: "summary_stats",  icon: "📈",  label: "Summary Statistics",        desc: "Min, max, mean, median, std, skew per numeric column",       default: true },
      { id: "distributions",  icon: "📊",  label: "Histogram Distributions",   desc: "10-bin histogram data for up to 8 numeric columns",         default: true },
      { id: "correlation",    icon: "🔗",  label: "Correlation Matrix",        desc: "Full correlation matrix across all numeric columns",        default: true },
      { id: "top_pairs",      icon: "🏆",  label: "Top Correlated Pairs",      desc: "Top 5 most correlated column combinations",                 default: true },
      { id: "value_counts",   icon: "🏷️",  label: "Categorical Value Counts",  desc: "Top 10 values for up to 5 categorical columns",            default: true },
      { id: "skewness",       icon: "📉",  label: "Skewness Analysis",         desc: "Detect which columns are skewed and need log transform",    default: false },
    ],
  },
  engineer: {
    emoji: "⚙️", title: "Feature Engineering",
    tikMsg: "Select which new features to create:",
    options: [
      { id: "ratios",         icon: "➗",  label: "Ratio Features",            desc: "Divide numeric columns against each other (e.g. price_per_sqft)",  default: true },
      { id: "log_transform",  icon: "📉",  label: "Log Transforms",            desc: "Apply log1p to skewed numeric columns (skew > 1.0)",              default: true },
      { id: "aggregations",   icon: "➕",  label: "Row Aggregations",          desc: "Sum and mean of all numeric columns per row",                     default: true },
      { id: "null_flags",     icon: "🚩",  label: "Missing Value Flags",       desc: "Binary flag: 1 if value is missing, 0 if not",                   default: true },
      { id: "polynomial",     icon: "🔢",  label: "Polynomial Features",       desc: "Square key numeric columns for non-linear relationships",         default: false },
      { id: "interactions",   icon: "🔗",  label: "Interaction Terms",         desc: "Multiply pairs of numeric columns together",                     default: false },
    ],
  },
};

export default function ProcessPage() {
  const router  = useRouter();
  const params  = useParams();
  const search  = useSearchParams();
  const action  = params?.action as string;
  const fileId  = search.get("file_id") || "";
  const fileName = search.get("file_name") || "your file";
  const { signOut } = useAuth();

  const meta = ACTION_OPTIONS[action];
  const [selected, setSelected]   = useState<Set<string>>(
    new Set(meta?.options.filter(o => o.default).map(o => o.id) || [])
  );
  const [running, setRunning]     = useState(false);
  const [result, setResult]       = useState<any>(null);
  const [error, setError]         = useState("");
  const [hovered, setHovered]     = useState<string | null>(null);

  if (!meta) return null;

  const toggleOption = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleRun = async () => {
    setError(""); setRunning(true);
    try {
      const res = await apiClient.post(`/${action}`, {
        file_id: fileId,
        options: Array.from(selected),
      });
      setResult(res.data.result);
    } catch (err: any) { setError(err.message ?? "Processing failed"); }
    finally { setRunning(false); }
  };

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-6 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()}
            className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">← Back</button>
          <span className="text-slate-700">|</span>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{meta.emoji} {meta.title}</span>
        </div>
        <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Logout</button>
      </header>

      <main className="relative z-20 max-w-4xl mx-auto px-4 md:px-6 py-10">

        {!result ? (
          <>
            <div className="text-center mb-6">
              <p className="text-[9px] font-black uppercase tracking-[0.5em] text-cyan-400/60 mb-2">Step 3 of 3</p>
              <div className="text-4xl mb-3">{meta.emoji}</div>
              <h1 className="text-2xl md:text-4xl font-black uppercase tracking-tighter text-white mb-1">{meta.title}</h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest">📄 {fileName}</p>
            </div>

            {/* Tiki */}
            <div className="flex items-center gap-3 justify-center mb-6">
              <style>{`@keyframes bob2{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}} @keyframes blink2{0%,90%,100%{transform:scaleY(1)}95%{transform:scaleY(0.1)}} .bob2{animation:bob2 2s ease-in-out infinite} .blink2{animation:blink2 3s ease-in-out infinite;transform-origin:center}`}</style>
              <div className="bob2 flex-shrink-0">
                <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                  <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
                  <path d="M9 10L11 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M19 10L17 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
                  <circle cx="9" cy="9" r="2" fill="#4ADE80"/><circle cx="19" cy="9" r="2" fill="#4ADE80"/>
                  <circle cx="10" cy="17" r="3" fill="white"/><circle cx="18" cy="17" r="3" fill="white"/>
                  <circle cx="10" cy="17" r="1.5" fill="black" className="blink2"/>
                  <circle cx="18" cy="17" r="1.5" fill="black" className="blink2"/>
                  <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
              <div className="relative">
                <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0"
                  style={{ borderTop:"5px solid transparent", borderBottom:"5px solid transparent", borderRight:"7px solid rgba(255,255,255,0.08)" }}/>
                <div className="px-4 py-2 rounded-2xl border border-white/10 backdrop-blur-md"
                  style={{ background:"rgba(255,255,255,0.04)" }}>
                  <p className="text-[9px] font-black uppercase tracking-widest text-slate-300">{meta.tikMsg}</p>
                </div>
              </div>
            </div>

            {/* Select all / none */}
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                {selected.size} of {meta.options.length} selected
              </p>
              <div className="flex gap-3">
                <button onClick={() => setSelected(new Set(meta.options.map(o => o.id)))}
                  className="text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Select All</button>
                <button onClick={() => setSelected(new Set())}
                  className="text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Clear All</button>
              </div>
            </div>

            {/* Option cards grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
              {meta.options.map(opt => {
                const isSelected = selected.has(opt.id);
                const isHov = hovered === opt.id;
                return (
                  <button key={opt.id}
                    onClick={() => toggleOption(opt.id)}
                    onMouseEnter={() => setHovered(opt.id)}
                    onMouseLeave={() => setHovered(null)}
                    className="relative text-left rounded-2xl border transition-all duration-200 p-4 flex items-start gap-3"
                    style={{
                      background: isSelected ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.02)",
                      border: isSelected ? "1px solid rgba(255,255,255,0.18)" : "1px solid rgba(255,255,255,0.06)",
                      backdropFilter: "blur(20px)",
                      boxShadow: isSelected
                        ? "0 0 20px rgba(6,182,212,0.06), inset 0 1px 0 rgba(255,255,255,0.08)"
                        : isHov ? "0 0 15px rgba(6,182,212,0.04)" : "none",
                    }}>

                    {/* Checkbox */}
                    <div className="flex-shrink-0 mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-all"
                      style={{
                        background: isSelected ? "white" : "transparent",
                        border: isSelected ? "1px solid white" : "1px solid rgba(255,255,255,0.2)",
                      }}>
                      {isSelected && <span className="text-black text-[8px] font-black leading-none">✓</span>}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-base">{opt.icon}</span>
                        <p className={`font-black uppercase tracking-widest text-[10px] transition-colors ${isSelected ? "text-white" : "text-slate-400"}`}>
                          {opt.label}
                        </p>
                      </div>
                      <p className="text-[9px] text-slate-600 leading-relaxed">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl mb-4 text-center">
                <p className="text-[9px] font-black text-red-400 uppercase tracking-widest">⚠ {error}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => router.back()}
                className="px-6 py-3.5 border border-white/8 text-slate-400 rounded-xl font-black uppercase tracking-widest text-[9px] hover:text-white hover:border-white/15 transition-all">
                ← Back
              </button>
              <button onClick={handleRun} disabled={running || selected.size === 0}
                className="flex-1 py-3.5 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-white/90 active:scale-[0.99] transition-all disabled:opacity-30">
                {running ? `Running ${meta.title}...` : `${meta.emoji} Run ${meta.title} (${selected.size} options)`}
              </button>
            </div>
          </>
        ) : (
          /* ── RESULTS ── */
          <div className="space-y-5">
            <div className="text-center mb-6">
              <div className="text-4xl mb-3">🎉</div>
              <h1 className="text-3xl font-black uppercase tracking-tighter text-white">{meta.title} Complete!</h1>
              <p className="text-slate-500 text-[10px] uppercase tracking-widest mt-1">Here's what Tiki did</p>
            </div>

            {/* Stats */}
            {(result.original_rows || result.features_created !== undefined) && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {result.original_rows  && <div className="text-center p-4 rounded-2xl border border-white/8" style={{background:"rgba(255,255,255,0.03)"}}><div className="text-white font-black text-2xl">{result.original_rows}</div><div className="text-[8px] text-slate-500 uppercase tracking-widest mt-1">Original Rows</div></div>}
                {result.cleaned_rows   && <div className="text-center p-4 rounded-2xl border border-white/8" style={{background:"rgba(255,255,255,0.03)"}}><div className="text-white font-black text-2xl">{result.cleaned_rows}</div><div className="text-[8px] text-slate-500 uppercase tracking-widest mt-1">Cleaned Rows</div></div>}
                {result.features_created !== undefined && <div className="text-center p-4 rounded-2xl border border-white/8" style={{background:"rgba(255,255,255,0.03)"}}><div className="text-white font-black text-2xl">+{result.features_created}</div><div className="text-[8px] text-slate-500 uppercase tracking-widest mt-1">New Features</div></div>}
                {result.overview?.rows && <div className="text-center p-4 rounded-2xl border border-white/8" style={{background:"rgba(255,255,255,0.03)"}}><div className="text-white font-black text-2xl">{result.overview.rows}</div><div className="text-[8px] text-slate-500 uppercase tracking-widest mt-1">Rows</div></div>}
              </div>
            )}

            {/* Actions taken */}
            {result.actions?.length > 0 && (
              <div className="p-5 rounded-2xl border border-white/8" style={{background:"rgba(255,255,255,0.03)"}}>
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-500 mb-3">What Tiki Did</p>
                <div className="space-y-2">
                  {result.actions.map((a: string, i: number) => (
                    <div key={i} className="flex items-start gap-3">
                      <span className="text-green-400 text-sm mt-0.5">✓</span>
                      <p className="text-[11px] text-white">{a}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* New features */}
            {result.new_features?.length > 0 && (
              <div className="p-5 rounded-2xl border border-white/8" style={{background:"rgba(255,255,255,0.03)"}}>
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-500 mb-3">New Features Created</p>
                <div className="space-y-2">
                  {result.new_features.map((f: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                      <div><p className="text-[10px] font-black text-white uppercase tracking-widest">{f.name}</p><p className="text-[9px] text-slate-500">{f.formula}</p></div>
                      <span className="text-[8px] border border-white/10 text-slate-400 px-2 py-1 rounded-full uppercase">{f.type}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary stats table */}
            {result.summary_stats && (
              <div className="p-5 rounded-2xl border border-white/8 overflow-x-auto" style={{background:"rgba(255,255,255,0.03)"}}>
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-500 mb-3">Summary Statistics</p>
                <table className="w-full text-[9px] min-w-[480px]">
                  <thead><tr className="text-slate-600 uppercase tracking-widest text-[8px]">
                    <th className="text-left py-2 pr-4">Column</th>
                    <th className="text-right py-2 px-2">Min</th><th className="text-right py-2 px-2">Max</th>
                    <th className="text-right py-2 px-2">Mean</th><th className="text-right py-2 px-2">Std</th>
                    <th className="text-right py-2 px-2">Nulls</th>
                  </tr></thead>
                  <tbody>
                    {Object.entries(result.summary_stats).map(([col, s]: [string, any]) => (
                      <tr key={col} className="border-t border-white/5">
                        <td className="py-2 pr-4 font-black text-slate-300 text-[9px]">{col}</td>
                        <td className="text-right py-2 px-2 text-slate-400">{s.min}</td>
                        <td className="text-right py-2 px-2 text-slate-400">{s.max}</td>
                        <td className="text-right py-2 px-2 text-slate-400">{s.mean}</td>
                        <td className="text-right py-2 px-2 text-slate-400">{s.std}</td>
                        <td className="text-right py-2 px-2 text-slate-400">{s.nulls}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Data preview */}
            {result.preview?.length > 0 && (
              <div className="p-5 rounded-2xl border border-white/8 overflow-x-auto" style={{background:"rgba(255,255,255,0.03)"}}>
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-500 mb-3">Data Preview (first 10 rows)</p>
                <table className="w-full text-[9px] min-w-[500px]">
                  <thead><tr>
                    {Object.keys(result.preview[0]).slice(0,7).map((col: string) => (
                      <th key={col} className="text-left py-2 pr-4 text-[8px] font-black uppercase tracking-widest text-slate-600">{col}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {result.preview.map((row: any, i: number) => (
                      <tr key={i} className="border-t border-white/5">
                        {Object.keys(result.preview[0]).slice(0,7).map((col: string) => (
                          <td key={col} className="py-2 pr-4 text-slate-400 truncate max-w-[100px]">{String(row[col] ?? "—")}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <details className="p-5 rounded-2xl border border-white/8" style={{background:"rgba(255,255,255,0.03)"}}>
              <summary className="text-[9px] font-black uppercase tracking-widest text-slate-500 cursor-pointer hover:text-white transition-colors">View Full JSON ↓</summary>
              <pre className="text-[9px] text-slate-500 mt-3 overflow-x-auto max-h-48 overflow-y-auto whitespace-pre-wrap">{JSON.stringify(result, null, 2)}</pre>
            </details>

            <div className="flex gap-3 flex-wrap">
              <button onClick={() => router.push(`/dashboard/analyze?file_id=${fileId}&file_name=${encodeURIComponent(fileName)}`)}
                className="px-6 py-3 border border-white/8 text-slate-400 rounded-xl font-black uppercase tracking-widest text-[9px] hover:text-white transition-all">
                ← Try Another
              </button>
              <button onClick={() => router.push("/dashboard")}
                className="px-6 py-3 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[9px] hover:bg-white/90 transition-all">
                New File +
              </button>
              <button onClick={() => router.push("/dashboard/history")}
                className="px-6 py-3 border border-white/8 text-slate-400 rounded-xl font-black uppercase tracking-widest text-[9px] hover:text-white transition-all">
                History 📋
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}