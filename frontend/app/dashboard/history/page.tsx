/**
 * app/dashboard/history/page.tsx — v2 with link to results page
 */
"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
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
      size: Math.random() * 1.2, speed: Math.random() * 0.04 + 0.005, opacity: Math.random(),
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

export default function HistoryPage() {
  const { signOut } = useAuth();
  const router = useRouter();
  const [files, setFiles]     = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  useEffect(() => {
    apiClient.get("/files")
      .then(res => setFiles(res.data.files || []))
      .catch(err => setError(err.message ?? "Failed to load history"))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (fileId: string) => {
    if (!confirm("Delete this file and all its analyses?")) return;
    try {
      await apiClient.delete(`/files/${fileId}`);
      setFiles(prev => prev.filter(f => f.id !== fileId));
    } catch (err: any) { setError(err.message ?? "Delete failed"); }
  };

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-8 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push("/dashboard")}
            className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">
            ← Dashboard
          </button>
          <span className="text-slate-700">|</span>
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Analysis History</span>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => router.push("/dashboard/settings")}
            className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">
            ⚙ Settings
          </button>
          <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">
            Logout
          </button>
        </div>
      </header>

      <main className="relative z-20 max-w-4xl mx-auto px-6 py-10">
        <div className="mb-8">
          <p className="text-[9px] font-black uppercase tracking-[0.5em] text-cyan-400/70 mb-1">Your Scans</p>
          <h1 className="text-4xl font-black uppercase tracking-tighter text-white">Analysis History</h1>
          <p className="text-slate-500 text-[11px] uppercase tracking-widest mt-1">
            {files.length > 0 ? `${files.length} file${files.length > 1 ? "s" : ""} uploaded` : "All files you've uploaded and analyzed"}
          </p>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-6">
            <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">⚠ {error}</p>
          </div>
        )}

        {loading && (
          <div className="text-center py-20">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 animate-pulse">Loading your history...</p>
          </div>
        )}

        {!loading && files.length === 0 && (
          <div className="text-center py-20 border border-white/5 rounded-2xl">
            <p className="text-5xl mb-4">📂</p>
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">No files yet</p>
            <p className="text-[10px] text-slate-600 mt-1 mb-6">Upload a CSV on the dashboard to get started</p>
            <button onClick={() => router.push("/dashboard")}
              className="px-6 py-3 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] transition-all">
              Go to Dashboard
            </button>
          </div>
        )}

        {!loading && files.length > 0 && (
          <div className="space-y-3">
            {files.map(file => (
              <div key={file.id}
                className="p-5 bg-white/3 border border-white/8 rounded-2xl hover:border-white/15 transition-all group">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <span className="text-2xl mt-0.5">📄</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-white font-black text-[11px] uppercase tracking-widest truncate">{file.file_name}</p>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        {file.row_count > 0 && <span className="text-[9px] text-slate-500 uppercase tracking-widest">{file.row_count} rows</span>}
                        {file.col_count > 0 && <span className="text-[9px] text-slate-500 uppercase tracking-widest">{file.col_count} cols</span>}
                        {file.file_size && <span className="text-[9px] text-slate-500 uppercase tracking-widest">{(file.file_size / 1024).toFixed(1)}KB</span>}
                        <span className="text-[9px] text-slate-600 uppercase tracking-widest">
                          {new Date(file.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => router.push(`/dashboard/results/${file.id}`)}
                      className="text-[9px] font-black uppercase tracking-widest text-cyan-400/60 hover:text-cyan-400 transition-colors px-3 py-1.5 rounded-lg hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/20">
                      View Results →
                    </button>
                    <button onClick={() => handleDelete(file.id)}
                      className="text-[9px] font-black uppercase tracking-widest text-slate-600 hover:text-red-400 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-500/10">
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}