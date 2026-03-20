/**
 * app/dashboard/results/[scanId]/page.tsx
 * View a detailed past scan result
 */
"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { useRouter, useParams } from "next/navigation";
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

const ACTION_EMOJI: Record<string, string> = {
  clean: "🧹", visualize: "📊", engineer: "⚙️", analyze: "🔍",
};

// ── Stat card ─────────────────────────────────────────────────────────────────
const StatCard = ({ label, value }: { label: string; value: any }) => (
  <div className="p-4 bg-white/3 border border-white/8 rounded-xl text-center">
    <div className="text-white font-black text-2xl">{String(value)}</div>
    <div className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">{label.replace(/_/g, " ")}</div>
  </div>
);

export default function ResultPage() {
  const { user, signOut } = useAuth();
  const router   = useRouter();
  const params   = useParams();
  const scanId   = params?.scanId as string;

  const [analyses, setAnalyses] = useState<any[]>([]);
  const [file, setFile]         = useState<any>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    if (!scanId) return;
    Promise.all([
      apiClient.get(`/files/${scanId}/analyses`),
      apiClient.get(`/files`),
    ])
      .then(([analysesRes, filesRes]) => {
        setAnalyses(analysesRes.data.analyses || []);
        const found = (filesRes.data.files || []).find((f: any) => f.id === scanId);
        setFile(found || null);
      })
      .catch(err => setError(err.message ?? "Failed to load results"))
      .finally(() => setLoading(false));
  }, [scanId]);

  const active = analyses[activeTab];

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      {/* Header */}
      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-8 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push("/dashboard/history")}
            className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">
            ← History
          </button>
          <span className="text-slate-700">|</span>
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Scan Results</span>
        </div>
        <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">
          Logout
        </button>
      </header>

      <main className="relative z-20 max-w-4xl mx-auto px-6 py-10">

        {/* File info */}
        {file && (
          <div className="mb-8 p-5 bg-white/3 border border-white/8 rounded-2xl flex items-start gap-4">
            <span className="text-3xl mt-0.5">📄</span>
            <div>
              <h1 className="text-white font-black text-lg uppercase tracking-widest">{file.file_name}</h1>
              <div className="flex items-center gap-4 mt-1 flex-wrap">
                {file.row_count > 0 && <span className="text-[9px] text-slate-500 uppercase tracking-widest">{file.row_count} rows</span>}
                {file.col_count > 0 && <span className="text-[9px] text-slate-500 uppercase tracking-widest">{file.col_count} columns</span>}
                {file.file_size && <span className="text-[9px] text-slate-500 uppercase tracking-widest">{(file.file_size / 1024).toFixed(1)}KB</span>}
                <span className="text-[9px] text-slate-600 uppercase tracking-widest">
                  {new Date(file.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                </span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-6">
            <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">⚠ {error}</p>
          </div>
        )}

        {loading && (
          <div className="text-center py-20">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 animate-pulse">Loading results...</p>
          </div>
        )}

        {!loading && analyses.length === 0 && (
          <div className="text-center py-20 border border-white/5 rounded-2xl">
            <p className="text-4xl mb-4">🔍</p>
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">No analyses yet for this file</p>
            <button onClick={() => router.push("/dashboard")}
              className="mt-6 px-6 py-3 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] transition-all">
              Analyze a File
            </button>
          </div>
        )}

        {!loading && analyses.length > 0 && (
          <>
            {/* Tabs — one per analysis run */}
            <div className="flex gap-2 mb-6 flex-wrap">
              {analyses.map((a, i) => (
                <button key={a.id} onClick={() => setActiveTab(i)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-black uppercase tracking-widest text-[9px] transition-all ${
                    activeTab === i
                      ? "bg-white text-black border-white"
                      : "bg-white/3 border-white/8 text-slate-400 hover:text-white hover:border-white/15"
                  }`}>
                  <span>{ACTION_EMOJI[a.action] || "📊"}</span>
                  {a.action}
                  <span className="text-[8px] opacity-60">
                    {new Date(a.created_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </button>
              ))}
            </div>

            {/* Active result */}
            {active && (
              <div className="space-y-4">
                {/* Actions taken */}
                {active.result?.actions?.length > 0 && (
                  <div className="p-5 bg-white/3 border border-white/8 rounded-2xl">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-3">What Tiki Did</p>
                    <div className="space-y-2">
                      {active.result.actions.map((a: string, i: number) => (
                        <div key={i} className="flex items-start gap-3">
                          <span className="text-green-400 font-black text-sm mt-0.5">✓</span>
                          <p className="text-[11px] text-white font-medium">{a}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Key stats grid */}
                {active.result && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {active.result.original_rows && <StatCard label="Original Rows" value={active.result.original_rows} />}
                    {active.result.cleaned_rows  && <StatCard label="Cleaned Rows"  value={active.result.cleaned_rows} />}
                    {active.result.original_cols && <StatCard label="Original Cols" value={active.result.original_cols} />}
                    {active.result.final_cols    && <StatCard label="Final Cols"     value={active.result.final_cols} />}
                    {active.result.features_created !== undefined && <StatCard label="New Features" value={`+${active.result.features_created}`} />}
                    {active.result.overview?.rows    && <StatCard label="Rows"    value={active.result.overview.rows} />}
                    {active.result.overview?.columns && <StatCard label="Columns" value={active.result.overview.columns} />}
                    {active.result.overview?.total_nulls !== undefined && <StatCard label="Total Nulls" value={active.result.overview.total_nulls} />}
                  </div>
                )}

                {/* New features list */}
                {active.result?.new_features?.length > 0 && (
                  <div className="p-5 bg-white/3 border border-white/8 rounded-2xl">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-3">New Features Created</p>
                    <div className="space-y-2">
                      {active.result.new_features.map((f: any, i: number) => (
                        <div key={i} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                          <div>
                            <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest">{f.name}</p>
                            <p className="text-[9px] text-slate-500">{f.formula}</p>
                          </div>
                          <span className="text-[8px] border border-white/10 text-slate-400 px-2 py-1 rounded-full uppercase tracking-widest">{f.type}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Summary stats */}
                {active.result?.summary_stats && (
                  <div className="p-5 bg-white/3 border border-white/8 rounded-2xl">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-3">Summary Statistics</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-[10px]">
                        <thead>
                          <tr className="text-slate-500 uppercase tracking-widest text-[8px]">
                            <th className="text-left py-2 pr-4">Column</th>
                            <th className="text-right py-2 px-3">Min</th>
                            <th className="text-right py-2 px-3">Max</th>
                            <th className="text-right py-2 px-3">Mean</th>
                            <th className="text-right py-2 px-3">Median</th>
                            <th className="text-right py-2 px-3">Std</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(active.result.summary_stats).map(([col, stats]: [string, any]) => (
                            <tr key={col} className="border-t border-white/5">
                              <td className="py-2 pr-4 font-black text-cyan-400 uppercase tracking-widest text-[9px]">{col}</td>
                              <td className="text-right py-2 px-3 text-slate-300">{stats.min}</td>
                              <td className="text-right py-2 px-3 text-slate-300">{stats.max}</td>
                              <td className="text-right py-2 px-3 text-slate-300">{stats.mean}</td>
                              <td className="text-right py-2 px-3 text-slate-300">{stats.median}</td>
                              <td className="text-right py-2 px-3 text-slate-300">{stats.std}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Full JSON */}
                <details className="p-5 bg-white/3 border border-white/8 rounded-2xl">
                  <summary className="text-[9px] font-black uppercase tracking-widest text-slate-500 cursor-pointer hover:text-white transition-colors">
                    View Raw JSON ↓
                  </summary>
                  <pre className="text-[9px] text-slate-400 mt-3 overflow-x-auto max-h-64 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {JSON.stringify(active.result, null, 2)}
                  </pre>
                </details>
              </div>
            )}
          </>
        )}

        {/* Back button */}
        <div className="mt-8 flex gap-3">
          <button onClick={() => router.push("/dashboard/history")}
            className="px-6 py-3 border border-white/8 text-slate-400 rounded-xl font-black uppercase tracking-widest text-[9px] hover:text-white hover:border-white/15 transition-all">
            ← Back to History
          </button>
          <button onClick={() => router.push("/dashboard")}
            className="px-6 py-3 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[9px] hover:scale-[1.02] transition-all">
            New Analysis +
          </button>
        </div>
      </main>
    </div>
  );
}