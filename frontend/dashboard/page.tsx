/**
 * app/dashboard/page.tsx — Full dashboard with profile dropdown
 */
"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import apiClient from "@/lib/api-client";

// ── Shared background components ─────────────────────────────────────────────
const CosmosBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d")!; let raf: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize); resize();
    const stars = Array.from({ length: 400 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 1.5, speed: Math.random() * 0.04 + 0.005, opacity: Math.random(),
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

// ── Profile dropdown ──────────────────────────────────────────────────────────
function ProfileDropdown() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [open, setOpen]         = useState(false);
  const [showPwForm, setShowPwForm] = useState(false);
  const [curPw, setCurPw]       = useState("");
  const [newPw, setNewPw]       = useState("");
  const [pwMsg, setPwMsg]       = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false); setShowPwForm(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault(); setPwMsg(""); setPwLoading(true);
    try {
      await apiClient.post("/auth/change-password", {
        current_password: curPw, new_password: newPw,
      });
      setPwMsg("Password updated! ✅");
      setCurPw(""); setNewPw("");
      setTimeout(() => { setShowPwForm(false); setOpen(false); setPwMsg(""); }, 2000);
    } catch (err: any) {
      setPwMsg(err.message ?? "Failed to update password");
    } finally { setPwLoading(false); }
  };

  const initials = (user?.name || user?.email || "?")
    .split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="relative" ref={ref}>
      {/* Avatar button */}
      <button onClick={() => { setOpen(!open); setShowPwForm(false); }}
        className="flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all group">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-400 to-green-400 flex items-center justify-center text-black font-black text-[10px]">
          {initials}
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-white transition-colors hidden sm:block max-w-[100px] truncate">
          {user?.name || user?.email?.split("@")[0]}
        </span>
        <svg className={`w-3 h-3 text-slate-600 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-black/90 border border-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl z-50 overflow-hidden">
          {/* User info */}
          <div className="px-5 py-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-green-400 flex items-center justify-center text-black font-black text-sm flex-shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-white font-black text-[11px] uppercase tracking-widest truncate">
                  {user?.name || "Explorer"}
                </p>
                <p className="text-slate-500 text-[10px] truncate">{user?.email}</p>
                <p className="text-[8px] text-cyan-400/60 uppercase tracking-widest mt-0.5">
                  Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Menu items */}
          {!showPwForm ? (
            <div className="p-2">
              <button
                onClick={() => setShowPwForm(true)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 transition-all text-left group"
              >
                <span className="text-lg">🔑</span>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 group-hover:text-white transition-colors">Change Password</p>
                  <p className="text-[9px] text-slate-600">Update your access code</p>
                </div>
              </button>

              <button
                onClick={() => router.push("/dashboard/history")}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 transition-all text-left group"
              >
                <span className="text-lg">📋</span>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 group-hover:text-white transition-colors">Analysis History</p>
                  <p className="text-[9px] text-slate-600">View past scans</p>
                </div>
              </button>

              <div className="border-t border-white/5 mt-1 pt-1">
                <button
                  onClick={signOut}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-500/10 transition-all text-left group"
                >
                  <span className="text-lg">🚪</span>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 group-hover:text-red-400 transition-colors">Sign Out</p>
                </button>
              </div>
            </div>
          ) : (
            /* Change password form */
            <form onSubmit={handleChangePw} className="p-4 space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <button type="button" onClick={() => setShowPwForm(false)}
                  className="text-slate-500 hover:text-white transition-colors text-[10px]">← Back</button>
                <p className="text-[10px] font-black uppercase tracking-widest text-white">Change Password</p>
              </div>
              <input type="password" placeholder="CURRENT PASSWORD" value={curPw}
                onChange={e => setCurPw(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-[10px] font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 uppercase tracking-widest transition-all" />
              <input type="password" placeholder="NEW PASSWORD (MIN 8 CHARS)" value={newPw}
                onChange={e => setNewPw(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-[10px] font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 uppercase tracking-widest transition-all" />
              {pwMsg && (
                <p className={`text-[9px] font-black uppercase tracking-widest text-center ${pwMsg.includes("✅") ? "text-green-400" : "text-red-400"}`}>
                  {pwMsg}
                </p>
              )}
              <button type="submit" disabled={pwLoading || !curPw || !newPw}
                className="w-full py-3 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] transition-all disabled:opacity-40">
                {pwLoading ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

// ── Action types ──────────────────────────────────────────────────────────────
type Stage  = "idle" | "uploaded" | "analyzed" | "result";
type Action = "clean" | "visualize" | "engineer";

const ACTION_INFO: Record<Action, { emoji: string; label: string; desc: string }> = {
  clean:     { emoji: "🧹", label: "Clean Data",          desc: "Fix nulls, remove dupes, standardize columns" },
  visualize: { emoji: "📊", label: "Visualize Data",      desc: "Stats, distributions, correlation matrix" },
  engineer:  { emoji: "⚙️", label: "Feature Engineering", desc: "Ratios, log transforms, aggregations, null flags" },
};

// ── Dashboard page ────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [stage, setStage]             = useState<Stage>("idle");
  const [fileId, setFileId]           = useState("");
  const [fileName, setFileName]       = useState("");
  const [suggestions, setSuggestions] = useState<Action[]>([]);
  const [selected, setSelected]       = useState<Action | null>(null);
  const [result, setResult]           = useState<any>(null);
  const [dataInfo, setDataInfo]       = useState<any>(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");
  const [dragOver, setDragOver]       = useState(false);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.endsWith(".csv")) { setError("Only CSV files are accepted"); return; }
    setError(""); setLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await apiClient.post("/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setFileId(res.data.file_id);
      setFileName(res.data.file_name);
      setStage("uploaded");
    } catch (err: any) { setError(err.message ?? "Upload failed"); }
    finally { setLoading(false); }
  }, []);

  const handleAnalyze = async () => {
    setError(""); setLoading(true);
    try {
      const res = await apiClient.post("/analyze", { file_id: fileId });
      setSuggestions(res.data.suggestions as Action[]);
      setDataInfo(res.data);
      setStage("analyzed");
    } catch (err: any) { setError(err.message ?? "Analysis failed"); }
    finally { setLoading(false); }
  };

  const handleRun = async () => {
    if (!selected) return;
    setError(""); setLoading(true);
    try {
      const res = await apiClient.post(`/${selected}`, { file_id: fileId });
      setResult(res.data.result);
      setStage("result");
    } catch (err: any) { setError(err.message ?? "Processing failed"); }
    finally { setLoading(false); }
  };

  const reset = () => {
    setStage("idle"); setFileId(""); setFileName(""); setSuggestions([]);
    setSelected(null); setResult(null); setError(""); setDataInfo(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const firstName = user?.name?.split(" ")[0] || "Explorer";

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      {/* ── HEADER with profile dropdown ── */}
      <header className="relative z-30 h-20 border-b border-white/5 flex items-center justify-between px-8 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
            <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
            <circle cx="10" cy="17" r="3" fill="white"/><circle cx="18" cy="17" r="3" fill="white"/>
            <circle cx="10" cy="17" r="1.5" fill="black"/><circle cx="18" cy="17" r="1.5" fill="black"/>
            <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">COSMOS // TERMINAL</span>
        </div>

        {/* Profile dropdown lives here */}
        <ProfileDropdown />
      </header>

      {/* ── MAIN ── */}
      <main className="relative z-20 flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-6 py-12">

        <div className="text-center mb-10">
          <p className="text-[9px] font-black uppercase tracking-[0.5em] text-cyan-400/70 mb-2">Main Terminal</p>
          <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tighter text-white">
            Hi {firstName}!
          </h1>
          <p className="text-slate-500 text-[11px] uppercase tracking-widest mt-2">
            {stage === "idle"     && "Upload a CSV to get started"}
            {stage === "uploaded" && `${fileName} — ready to analyze`}
            {stage === "analyzed" && "Tiki analyzed your data — choose an action"}
            {stage === "result"   && "Analysis complete!"}
          </p>
        </div>

        {/* ── THE BOX ── */}
        <div className="w-full max-w-2xl p-8 md:p-10 bg-black/50 border border-white/8 backdrop-blur-2xl rounded-[2rem] shadow-2xl space-y-5">

          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
              <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">⚠ {error}</p>
            </div>
          )}

          {/* ── IDLE: drag & drop upload ── */}
          {stage === "idle" && (
            <div className="space-y-4">
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full border-2 border-dashed rounded-2xl p-14 flex flex-col items-center gap-3 cursor-pointer transition-all ${
                  dragOver ? "border-cyan-500/60 bg-cyan-500/5" : "border-white/10 hover:border-white/20 hover:bg-white/2"
                }`}
              >
                <span className="text-5xl">{dragOver ? "⬇️" : "📂"}</span>
                <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                  {dragOver ? "Drop it!" : "Drag & drop your CSV here"}
                </p>
                <p className="text-[9px] uppercase tracking-widest text-slate-600">or click to browse • Max 10MB • CSV only</p>
              </div>
              <input ref={fileInputRef} type="file" accept=".csv" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
              <button onClick={() => fileInputRef.current?.click()} disabled={loading}
                className="w-full py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? "Uploading..." : "+ Initiate Upload"}
              </button>
            </div>
          )}

          {/* ── UPLOADED: analyze ── */}
          {stage === "uploaded" && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/20 rounded-xl">
                <span className="text-2xl">✅</span>
                <div>
                  <p className="text-[11px] font-black text-green-400 uppercase tracking-widest">{fileName}</p>
                  <p className="text-[9px] text-slate-500 uppercase tracking-widest mt-0.5">Uploaded to COSMOS cloud</p>
                </div>
              </div>
              <button onClick={handleAnalyze} disabled={loading}
                className="w-full py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50">
                {loading ? "Analyzing..." : "🔍 Analyze Dataset"}
              </button>
              <button onClick={reset}
                className="w-full py-3 bg-white/5 border border-white/10 text-slate-400 rounded-xl font-black uppercase tracking-widest text-[9px] hover:bg-white/8 transition-all">
                ← Upload Different File
              </button>
            </div>
          )}

          {/* ── ANALYZED: pick action ── */}
          {stage === "analyzed" && (
            <div className="space-y-4">
              {/* Dataset stats */}
              {dataInfo && (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Rows",    val: dataInfo.rows },
                    { label: "Columns", val: dataInfo.columns },
                    { label: "Nulls",   val: dataInfo.total_nulls },
                  ].map(s => (
                    <div key={s.label} className="text-center p-3 bg-white/3 border border-white/8 rounded-xl">
                      <div className="text-white font-black text-xl">{s.val}</div>
                      <div className="text-[9px] text-slate-500 uppercase tracking-widest">{s.label}</div>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-cyan-400">
                Tiki recommends:
              </p>

              <div className="space-y-2">
                {(["clean", "visualize", "engineer"] as Action[]).map(action => {
                  const info = ACTION_INFO[action];
                  const recommended = suggestions.includes(action);
                  const isSelected  = selected === action;
                  return (
                    <button key={action} onClick={() => setSelected(action)}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all text-left ${
                        isSelected
                          ? "bg-white text-black border-white"
                          : recommended
                          ? "bg-cyan-500/8 border-cyan-500/30 text-white hover:bg-cyan-500/15"
                          : "bg-white/3 border-white/8 text-slate-400 hover:bg-white/5 hover:text-white"
                      }`}>
                      <span className="text-2xl">{info.emoji}</span>
                      <div className="flex-1">
                        <div className="font-black uppercase tracking-widest text-[10px] flex items-center gap-2">
                          {info.label}
                          {recommended && !isSelected && (
                            <span className="text-cyan-400 text-[8px] border border-cyan-400/30 px-1.5 py-0.5 rounded-full">Recommended</span>
                          )}
                        </div>
                        <div className={`text-[9px] font-medium mt-0.5 ${isSelected ? "text-black/60" : "text-slate-500"}`}>
                          {info.desc}
                        </div>
                      </div>
                      {isSelected && <span className="text-black font-black">✓</span>}
                    </button>
                  );
                })}
              </div>

              <button onClick={handleRun} disabled={!selected || loading}
                className="w-full py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-30">
                {loading ? "Running..." : selected ? `Run ${ACTION_INFO[selected].label} →` : "Select an Action First"}
              </button>
            </div>
          )}

          {/* ── RESULT ── */}
          {stage === "result" && result && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/20 rounded-xl">
                <span className="text-2xl">🎉</span>
                <div>
                  <p className="text-[11px] font-black text-green-400 uppercase tracking-widest">
                    {selected && ACTION_INFO[selected].label} Complete!
                  </p>
                  <p className="text-[9px] text-slate-500 mt-0.5 uppercase tracking-widest">Results saved to your history</p>
                </div>
              </div>

              {/* Show actions taken */}
              {result.actions?.length > 0 && (
                <div className="space-y-1.5 p-4 bg-white/3 border border-white/8 rounded-xl">
                  <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-2">What Tiki did:</p>
                  {result.actions.map((a: string, i: number) => (
                    <p key={i} className="text-[10px] text-cyan-400 font-bold flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">✓</span>{a}
                    </p>
                  ))}
                </div>
              )}

              {/* Key numbers */}
              {(result.original_rows || result.features_created || result.overview?.rows) && (
                <div className="grid grid-cols-2 gap-2">
                  {result.original_rows && <div className="p-3 bg-white/3 border border-white/8 rounded-xl text-center"><div className="text-white font-black">{result.original_rows} → {result.cleaned_rows}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest">Rows</div></div>}
                  {result.features_created && <div className="p-3 bg-white/3 border border-white/8 rounded-xl text-center"><div className="text-white font-black">+{result.features_created}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest">New Features</div></div>}
                  {result.overview?.total_nulls !== undefined && <div className="p-3 bg-white/3 border border-white/8 rounded-xl text-center"><div className="text-white font-black">{result.overview.total_nulls}</div><div className="text-[9px] text-slate-500 uppercase tracking-widest">Nulls</div></div>}
                </div>
              )}

              {/* Full JSON collapsible */}
              <details className="p-4 bg-white/3 border border-white/8 rounded-xl">
                <summary className="text-[9px] text-slate-500 uppercase tracking-widest cursor-pointer hover:text-white transition-colors font-bold">
                  View full JSON result ↓
                </summary>
                <pre className="text-[9px] text-slate-400 mt-3 overflow-x-auto max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </details>

              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => { setStage("analyzed"); setResult(null); setSelected(null); }}
                  className="py-3 bg-white/5 border border-white/10 text-white rounded-xl font-black uppercase tracking-widest text-[9px] hover:bg-white/10 transition-all">
                  ← Try Another Action
                </button>
                <button onClick={reset}
                  className="py-3 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[9px] hover:scale-[1.02] transition-all">
                  New File +
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick nav */}
        <div className="mt-6 flex gap-4">
          <button onClick={() => window.location.href = "/dashboard/history"}
            className="text-[9px] font-black uppercase tracking-widest text-slate-600 hover:text-white transition-colors">
            📋 View History
          </button>
        </div>
      </main>
    </div>
  );
}