/**
 * app/dashboard/viz-tool/page.tsx
 * User picks Power BI style OR Tableau style
 */
"use client";

import { useRef, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";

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
    <div className="absolute inset-[100px] rounded-full bg-gradient-to-tr from-slate-900 via-slate-800 to-slate-400 border border-white/5" />
  </div>
);
const DigitalSun = () => (
  <div className="fixed -bottom-[150px] -left-[150px] w-[600px] h-[600px] z-10 pointer-events-none">
    <div className="absolute inset-0 rounded-full bg-orange-600/20 blur-[120px] animate-pulse" />
    <div className="absolute inset-[150px] rounded-full bg-gradient-to-bl from-yellow-300 via-orange-500 to-red-600 shadow-[0_0_80px_rgba(249,115,22,0.3)]" />
  </div>
);

const TOOLS = [
  {
    id: "powerbi",
    name: "Power BI Style",
    tagline: "Microsoft-style business intelligence",
    icon: "📊",
    color: "#f59e0b",
    glowColor: "rgba(245,158,11,0.15)",
    borderHover: "rgba(245,158,11,0.4)",
    what: "Power BI focuses on business dashboards — KPI cards, bar charts, donut charts, and data tables. Best for business metrics, sales data, and performance tracking.",
    charts: ["KPI Cards", "Bar & Column Charts", "Donut/Pie Charts", "Area Charts", "Data Tables", "Scatter Plots", "Correlation Heatmap", "Histogram"],
    best_for: "Business data, sales reports, performance metrics",
  },
  {
    id: "tableau",
    name: "Tableau Style",
    tagline: "Data exploration & storytelling",
    icon: "🎨",
    color: "#06b6d4",
    glowColor: "rgba(6,182,212,0.15)",
    borderHover: "rgba(6,182,212,0.4)",
    what: "Tableau focuses on data storytelling and exploration — treemaps, bubble charts, box plots, and geographic views. Best for exploring patterns and telling data stories.",
    charts: ["Treemap", "Bubble Chart", "Box Plot", "Line Trends", "Stacked Bar", "Heat Calendar", "Waterfall Chart", "Funnel Chart"],
    best_for: "Data exploration, pattern discovery, storytelling",
  },
];

export default function ChooseToolPage() {
  const router = useRouter();
  const search = useSearchParams();
  const { signOut } = useAuth();
  const fileId   = search.get("file_id") || "";
  const fileName = search.get("file_name") || "your file";
  const [hovered, setHovered] = useState<string | null>(null);

  const handleChoose = (toolId: string) => {
    router.push(`/dashboard/viz-options/${toolId}?file_id=${fileId}&file_name=${encodeURIComponent(fileName)}`);
  };

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-6 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">← Back</button>
          <span className="text-slate-700">|</span>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">📊 Choose Viz Tool</span>
        </div>
        <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Logout</button>
      </header>

      <main className="relative z-20 max-w-4xl mx-auto px-4 md:px-6 py-10">
        <div className="text-center mb-10">
          <p className="text-[9px] font-black uppercase tracking-[0.5em] text-cyan-400/60 mb-2">Data Visualization</p>
          <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-white mb-3">
            Choose your tool
          </h1>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest">
            Both tools use the same data — just different chart styles
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/3 mt-3">
            <span className="text-sm">📄</span>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{fileName}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TOOLS.map(tool => {
            const isHov = hovered === tool.id;
            return (
              <button key={tool.id}
                onClick={() => handleChoose(tool.id)}
                onMouseEnter={() => setHovered(tool.id)}
                onMouseLeave={() => setHovered(null)}
                className="relative text-left rounded-2xl border transition-all duration-300 overflow-hidden"
                style={{
                  background: isHov ? tool.glowColor : "rgba(255,255,255,0.03)",
                  border: `1px solid ${isHov ? tool.borderHover : "rgba(255,255,255,0.08)"}`,
                  backdropFilter: "blur(20px)",
                  boxShadow: isHov
                    ? `0 0 50px ${tool.glowColor}, 0 8px 30px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)`
                    : "0 4px 20px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.04)",
                }}>
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
                {isHov && (
                  <div className="absolute top-0 left-0 right-0 h-32 pointer-events-none"
                    style={{ background: `radial-gradient(ellipse at 50% 0%, ${tool.glowColor} 0%, transparent 70%)` }} />
                )}

                <div className="p-8 relative">
                  {/* Big icon */}
                  <div className="text-5xl mb-4">{tool.icon}</div>
                  <h2 className="font-black uppercase tracking-widest text-xl text-white mb-1" style={{ color: isHov ? tool.color : "white" }}>
                    {tool.name}
                  </h2>
                  <p className="text-[10px] text-slate-500 mb-5">{tool.tagline}</p>

                  {/* What it is */}
                  <p className="text-[10px] text-slate-400 leading-relaxed mb-5">{tool.what}</p>

                  {/* Charts grid */}
                  <div className="mb-5">
                    <p className="text-[8px] font-black uppercase tracking-widest text-slate-600 mb-2">Charts included</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {tool.charts.map(chart => (
                        <div key={chart} className="flex items-center gap-1.5">
                          <div className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: tool.color }} />
                          <span className="text-[9px] text-slate-500 uppercase tracking-widest">{chart}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Best for */}
                  <div className="px-3 py-2 rounded-xl border border-white/5 bg-white/3 mb-6">
                    <p className="text-[8px] font-black uppercase tracking-widest text-slate-600 mb-0.5">Best for</p>
                    <p className="text-[9px] text-slate-400">{tool.best_for}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest transition-colors"
                      style={{ color: isHov ? tool.color : "#475569" }}>
                      Use {tool.name} →
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}