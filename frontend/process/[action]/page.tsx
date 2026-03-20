/**
 * app/dashboard/process/[action]/page.tsx
 * Shows all options for the chosen action, runs it, shows results
 */
"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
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

// ── All options per action ────────────────────────────────────────────────────
const ACTION_META: Record<string, {
  emoji: string; title: string; color: string; tagColor: string; tikMsg: string;
  steps: { icon: string; title: string; desc: string }[];
}> = {
  clean: {
    emoji: "🧹", title: "Data Cleaning", color: "green", tagColor: "text-green-400",
    tikMsg: "I'll clean your data using 14 methods — here's what I'll do:",
    steps: [
      { icon: "🗑️", title: "Remove Empty Rows & Columns",    desc: "Drop rows and columns that are completely empty" },
      { icon: "👯", title: "Remove Duplicate Rows",          desc: "Find and delete identical rows" },
      { icon: "🔤", title: "Standardize Column Names",       desc: "Convert to lowercase_snake_case" },
      { icon: "✂️", title: "Strip Whitespace",               desc: "Remove extra spaces from text values" },
      { icon: "🔧", title: "Fix Data Types",                 desc: "Auto-convert text columns that look like numbers or dates" },
      { icon: "📝", title: "Standardize Text Values",        desc: "Lowercase, collapse spaces, remove special chars" },
      { icon: "📅", title: "Standardize Date Formats",       desc: "Detect and normalize all date columns" },
      { icon: "❓", title: "Handle Null Values",             desc: "Numeric → mean/median, Text → mode, Dates → forward fill, >70% null → drop" },
      { icon: "📉", title: "Remove Outliers (IQR)",          desc: "Cap extreme values using 3× IQR method" },
      { icon: "🆔", title: "Remove ID-like Columns",         desc: "Drop columns where every row is unique (useless for analysis)" },
      { icon: "📏", title: "Normalize Numeric Columns",      desc: "Add Z-score scaled version of every numeric column" },
      { icon: "🏷️", title: "Encode Categorical Columns",     desc: "Convert text categories to numbers for ML readiness" },
      { icon: "➕", title: "Fix Negative Values",            desc: "Age, price, salary etc. can't be negative — auto-fixed" },
      { icon: "⚡", title: "Drop Zero-Variance Columns",    desc: "Remove columns where every value is the same" },
    ],
  },
  visualize: {
    emoji: "📊", title: "Data Visualization", color: "blue", tagColor: "text-blue-400",
    tikMsg: "I'll generate all this visual data — ready for charts on the frontend:",
    steps: [
      { icon: "📋", title: "Dataset Overview",          desc: "Rows, columns, null counts, duplicate rows" },
      { icon: "📈", title: "Summary Statistics",        desc: "Min, max, mean, median, std, skew for every numeric column" },
      { icon: "📊", title: "Histogram Distributions",  desc: "10-bin histogram data for up to 8 numeric columns" },
      { icon: "🔗", title: "Correlation Matrix",        desc: "Full correlation matrix across all numeric columns" },
      { icon: "🏆", title: "Top Correlated Pairs",      desc: "Top 5 most correlated column pairs" },
      { icon: "🏷️", title: "Categorical Value Counts",  desc: "Top 10 values for up to 5 categorical columns" },
      { icon: "📉", title: "Skewness Analysis",         desc: "Detect skewed columns that need log transform" },
    ],
  },
  engineer: {
    emoji: "⚙️", title: "Feature Engineering", color: "orange", tagColor: "text-orange-400",
    tikMsg: "I'll automatically create powerful new features from your existing data:",
    steps: [
      { icon: "➗", title: "Ratio Features",                desc: "Divide numeric columns against each other (e.g. price_per_sqft)" },
      { icon: "📉", title: "Log Transforms",                desc: "Apply log1p to skewed numeric columns (skew > 1.0)" },
      { icon: "➕", title: "Row Aggregations",              desc: "Sum and mean of all numeric columns per row" },
      { icon: "🚩", title: "Missing Value Flags",           desc: "Binary flag columns: 1 if value is missing, 0 if not" },
      { icon: "🔢", title: "Polynomial Features",          desc: "Square key numeric columns for non-linear relationships" },
      { icon: "🔗", title: "Interaction Terms",            desc: "Multiply pairs of numeric columns together" },
    ],
  },
};

const colorMap: Record<string, string> = {
  green:  "border-green-500/20 bg-green-500/5",
  blue:   "border-blue-500/20 bg-blue-500/5",
  orange: "border-orange-500/20 bg-orange-500/5",
};

export default function ProcessPage() {
  const router  = useRouter();
  const params  = useParams();
  const search  = useSearchParams();
  const action  = params?.action as string;
  const fileId  = search.get("file_id") || "";
  const fileName = search.get("file_name") || "your file";
  const { signOut } = useAuth();

  const [running, setRunning]   = useState(false);
  const [result, setResult]     = useState<any>(null);
  const [error, setError]       = useState("");

  const meta = ACTION_META[action];
  if (!meta) return null;

  const handleRun = async () => {
    setError(""); setRunning(true);
    try {
      const res = await apiClient.post(`/${action}`, { file_id: fileId });
      setResult(res.data.result);
    } catch (err: any) { setError(err.message ?? "Processing failed"); }
    finally { setRunning(false); }
  };

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-8 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()}
            className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">← Back</button>
          <span className="text-slate-700">|</span>
          <span className={`text-[10px] font-black uppercase tracking-[0.3em] ${meta.tagColor}`}>{meta.title}</span>
        </div>
        <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Logout</button>
      </header>

      <main className="relative z-20 max-w-4xl mx-auto px-6 py-10">

        {!result ? (
          <>
            {/* Title */}
            <div className="text-center mb-8">
              <p className="text-[9px] font-black uppercase tracking-[0.5em] text-cyan-400/60 mb-2">Step 3 of 3</p>
              <div className="text-5xl mb-3">{meta.emoji}</div>
              <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter text-white mb-2">{meta.title}</h1>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full mt-1">
                <span className="text-sm">📄</span>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">{fileName}</span>
              </div>
            </div>

            {/* Tiki message */}
            <div className="flex items-center gap-3 justify-center mb-6">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
                <path d="M9 10L11 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
                <path d="M19 10L17 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="9" cy="9" r="2" fill="#4ADE80"/><circle cx="19" cy="9" r="2" fill="#4ADE80"/>
                <circle cx="10" cy="17" r="3" fill="white"/><circle cx="18" cy="17" r="3" fill="white"/>
                <circle cx="10" cy="17" r="1.5" fill="black"/><circle cx="18" cy="17" r="1.5" fill="black"/>
                <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              <div className="px-4 py-2 bg-black/60 border border-cyan-500/20 rounded-full backdrop-blur-md">
                <p className="text-[9px] font-black uppercase tracking-widest text-cyan-300">{meta.tikMsg}</p>
              </div>
            </div>

            {/* Steps grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
              {meta.steps.map((step, i) => (
                <div key={i} className={`flex items-start gap-3 p-4 border rounded-2xl ${colorMap[meta.color]}`}>
                  <span className="text-2xl flex-shrink-0">{step.icon}</span>
                  <div>
                    <p className={`font-black uppercase tracking-widest text-[10px] ${meta.tagColor} mb-1`}>{step.title}</p>
                    <p className="text-[9px] text-slate-500 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-4">
                <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">⚠ {error}</p>
              </div>
            )}

            {/* Run button */}
            <div className="flex gap-3">
              <button onClick={() => router.back()}
                className="px-6 py-4 border border-white/8 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:text-white hover:border-white/20 transition-all">
                ← Choose Different
              </button>
              <button onClick={handleRun} disabled={running}
                className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-[11px] hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 ${
                  meta.color === "green" ? "bg-green-500 text-black" :
                  meta.color === "blue"  ? "bg-blue-500 text-white"  : "bg-orange-500 text-black"
                }`}>
                {running ? `Running ${meta.title}...` : `${meta.emoji} Run ${meta.title} Now`}
              </button>
            </div>
          </>
        ) : (
          /* ── RESULTS ── */
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">🎉</div>
              <h1 className="text-3xl font-black uppercase tracking-tighter text-white">{meta.title} Complete!</h1>
              <p className="text-slate-500 text-[10px] uppercase tracking-widest mt-1">Here's what Tiki did to your data</p>
            </div>

            {/* Summary stats */}
            {(result.original_rows || result.features_created !== undefined || result.overview) && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {result.original_rows    && <div className="text-center p-4 bg-white/3 border border-white/8 rounded-2xl"><div className="text-white font-black text-2xl">{result.original_rows}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Original Rows</div></div>}
                {result.cleaned_rows     && <div className="text-center p-4 bg-white/3 border border-white/8 rounded-2xl"><div className="text-white font-black text-2xl">{result.cleaned_rows}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Cleaned Rows</div></div>}
                {result.original_cols    && <div className="text-center p-4 bg-white/3 border border-white/8 rounded-2xl"><div className="text-white font-black text-2xl">{result.original_cols}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Original Cols</div></div>}
                {result.final_cols       && <div className="text-center p-4 bg-white/3 border border-white/8 rounded-2xl"><div className="text-white font-black text-2xl">{result.final_cols}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Final Cols</div></div>}
                {result.features_created !== undefined && <div className="text-center p-4 bg-white/3 border border-white/8 rounded-2xl"><div className="text-white font-black text-2xl">+{result.features_created}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">New Features</div></div>}
                {result.overview?.rows      && <div className="text-center p-4 bg-white/3 border border-white/8 rounded-2xl"><div className="text-white font-black text-2xl">{result.overview.rows}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Rows</div></div>}
                {result.overview?.columns   && <div className="text-center p-4 bg-white/3 border border-white/8 rounded-2xl"><div className="text-white font-black text-2xl">{result.overview.columns}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Columns</div></div>}
              </div>
            )}

            {/* Actions taken */}
            {result.actions?.length > 0 && (
              <div className="p-5 bg-white/3 border border-white/8 rounded-2xl">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-3">What Tiki Did</p>
                <div className="space-y-2">
                  {result.actions.map((a: string, i: number) => (
                    <div key={i} className="flex items-start gap-3">
                      <span className="text-green-400 font-black mt-0.5">✓</span>
                      <p className="text-[11px] text-white">{a}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* New features */}
            {result.new_features?.length > 0 && (
              <div className="p-5 bg-white/3 border border-white/8 rounded-2xl">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-3">New Features Created</p>
                <div className="space-y-2">
                  {result.new_features.map((f: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                      <div>
                        <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest">{f.name}</p>
                        <p className="text-[9px] text-slate-500">{f.formula}</p>
                      </div>
                      <span className="text-[8px] border border-white/10 text-slate-400 px-2 py-1 rounded-full uppercase tracking-widest">{f.type}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary stats table */}
            {result.summary_stats && (
              <div className="p-5 bg-white/3 border border-white/8 rounded-2xl overflow-x-auto">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-3">Summary Statistics</p>
                <table className="w-full text-[10px] min-w-[500px]">
                  <thead>
                    <tr className="text-slate-500 uppercase tracking-widest text-[8px]">
                      <th className="text-left py-2 pr-4">Column</th>
                      <th className="text-right py-2 px-2">Min</th>
                      <th className="text-right py-2 px-2">Max</th>
                      <th className="text-right py-2 px-2">Mean</th>
                      <th className="text-right py-2 px-2">Median</th>
                      <th className="text-right py-2 px-2">Std</th>
                      <th className="text-right py-2 px-2">Nulls</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(result.summary_stats).map(([col, stats]: [string, any]) => (
                      <tr key={col} className="border-t border-white/5">
                        <td className="py-2 pr-4 font-black text-blue-400 uppercase tracking-widest text-[9px]">{col}</td>
                        <td className="text-right py-2 px-2 text-slate-300">{stats.min}</td>
                        <td className="text-right py-2 px-2 text-slate-300">{stats.max}</td>
                        <td className="text-right py-2 px-2 text-slate-300">{stats.mean}</td>
                        <td className="text-right py-2 px-2 text-slate-300">{stats.median}</td>
                        <td className="text-right py-2 px-2 text-slate-300">{stats.std}</td>
                        <td className="text-right py-2 px-2 text-slate-300">{stats.nulls}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Data preview table */}
            {result.preview?.length > 0 && (
              <div className="p-5 bg-white/3 border border-white/8 rounded-2xl overflow-x-auto">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-3">Data Preview (first 10 rows)</p>
                <table className="w-full text-[9px] min-w-[600px]">
                  <thead>
                    <tr>
                      {Object.keys(result.preview[0]).slice(0,8).map((col: string) => (
                        <th key={col} className="text-left py-2 pr-4 text-[8px] font-black uppercase tracking-widest text-slate-500">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.preview.map((row: any, i: number) => (
                      <tr key={i} className="border-t border-white/5">
                        {Object.keys(result.preview[0]).slice(0,8).map((col: string) => (
                          <td key={col} className="py-2 pr-4 text-slate-300 truncate max-w-[120px]">{String(row[col] ?? "—")}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Full JSON */}
            <details className="p-5 bg-white/3 border border-white/8 rounded-2xl">
              <summary className="text-[9px] font-black uppercase tracking-widest text-slate-500 cursor-pointer hover:text-white transition-colors">View Full JSON ↓</summary>
              <pre className="text-[9px] text-slate-400 mt-3 overflow-x-auto max-h-64 overflow-y-auto whitespace-pre-wrap">{JSON.stringify(result, null, 2)}</pre>
            </details>

            {/* Action buttons */}
            <div className="flex gap-3 flex-wrap">
              <button onClick={() => router.push(`/dashboard/analyze?file_id=${fileId}&file_name=${encodeURIComponent(fileName)}`)}
                className="px-6 py-3 border border-white/8 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[9px] hover:text-white hover:border-white/20 transition-all">
                ← Try Another Action
              </button>
              <button onClick={() => router.push("/dashboard")}
                className="px-6 py-3 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-[9px] hover:scale-[1.02] transition-all">
                Upload New File +
              </button>
              <button onClick={() => router.push("/dashboard/history")}
                className="px-6 py-3 border border-white/8 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[9px] hover:text-white hover:border-white/20 transition-all">
                View History 📋
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}