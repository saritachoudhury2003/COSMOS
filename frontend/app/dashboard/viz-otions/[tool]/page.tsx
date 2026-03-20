/**
 * app/dashboard/viz-options/[tool]/page.tsx
 * Select which charts to generate for Power BI or Tableau style
 */
"use client";

import { useState, useRef, useEffect } from "react";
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
    const stars = Array.from({ length: 280 }, () => ({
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

// ── All chart options per tool ─────────────────────────────────────────────────
const TOOL_OPTIONS: Record<string, {
  name: string; icon: string; color: string;
  charts: { id: string; icon: string; label: string; desc: string; default: boolean }[];
}> = {
  powerbi: {
    name: "Power BI Style", icon: "📊", color: "#f59e0b",
    charts: [
      { id: "kpi_cards",      icon: "🃏", label: "KPI Cards",           desc: "Total rows, columns, nulls, numeric column count",                  default: true },
      { id: "bar_chart",      icon: "📊", label: "Bar Chart",           desc: "Compare mean values across all numeric columns",                    default: true },
      { id: "area_chart",     icon: "📈", label: "Area Chart / Histogram", desc: "Distribution curve for the most important numeric column",        default: true },
      { id: "grouped_bar",    icon: "📉", label: "Grouped Bar",         desc: "Min, Max and Mean side by side for each numeric column",           default: true },
      { id: "donut_chart",    icon: "🍩", label: "Donut / Pie Chart",   desc: "Category breakdown for your top categorical column",               default: true },
      { id: "scatter_plot",   icon: "⚡", label: "Scatter Plot",        desc: "Relationship between your top two numeric columns",                 default: true },
      { id: "data_table",     icon: "📋", label: "Summary Stats Table", desc: "Min, max, mean, median, std for every numeric column",             default: true },
      { id: "correlation",    icon: "🔗", label: "Correlation Heatmap", desc: "Colour-coded matrix showing which columns are related",             default: false },
      { id: "top_corr",       icon: "🏆", label: "Top Correlations",    desc: "Horizontal bar showing the 5 strongest column relationships",       default: false },
      { id: "value_counts",   icon: "🏷️", label: "Category Bar Charts", desc: "Bar chart for each categorical column showing top values",         default: false },
    ],
  },
  tableau: {
    name: "Tableau Style", icon: "🎨", color: "#06b6d4",
    charts: [
      { id: "kpi_cards",      icon: "🃏", label: "KPI Summary Cards",   desc: "Overview metrics — rows, columns, nulls, numeric columns",          default: true },
      { id: "treemap",        icon: "🗺️", label: "Treemap",             desc: "Category sizes visualized as nested coloured rectangles",           default: true },
      { id: "bubble_chart",   icon: "🫧", label: "Bubble Chart",        desc: "Scatter plot where bubble size = a third variable",                 default: true },
      { id: "stacked_bar",    icon: "📊", label: "Stacked Bar Chart",   desc: "Column values stacked to show composition",                        default: true },
      { id: "line_trend",     icon: "📈", label: "Line Trend",          desc: "Trend line connecting column means to show relative values",       default: true },
      { id: "box_plot",       icon: "📦", label: "Box Plot",            desc: "Min, Q1, Median, Q3, Max distribution for numeric columns",        default: false },
      { id: "waterfall",      icon: "💧", label: "Waterfall Chart",     desc: "Cumulative changes across columns — shows what adds and removes",  default: false },
      { id: "heat_table",     icon: "🌡️", label: "Heat Table",          desc: "Table where cell colours show relative data magnitude",            default: false },
      { id: "funnel",         icon: "🔽", label: "Funnel Chart",        desc: "Values decreasing in size — great for showing data drop-off",      default: false },
      { id: "correlation",    icon: "🔗", label: "Correlation Matrix",  desc: "Tableau-style heatmap of column correlations",                     default: false },
    ],
  },
};

export default function VizOptionsPage() {
  const router  = useRouter();
  const params  = useParams();
  const search  = useSearchParams();
  const { signOut } = useAuth();
  const tool     = params?.tool as string;
  const fileId   = search.get("file_id") || "";
  const fileName = search.get("file_name") || "your file";

  const meta = TOOL_OPTIONS[tool];
  const [selected, setSelected] = useState<Set<string>>(
    new Set(meta?.charts.filter(c => c.default).map(c => c.id) || [])
  );
  const [running, setRunning] = useState(false);
  const [error, setError]     = useState("");
  const [hovered, setHovered] = useState<string | null>(null);

  if (!meta) return null;
  const accentColor = meta.color;

  const toggle = (id: string) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const handleRun = async () => {
    setError(""); setRunning(true);
    try {
      const res = await apiClient.post("/visualize", { file_id: fileId });
      // Store data and selections in sessionStorage then navigate to dashboard
      sessionStorage.setItem("viz_data", JSON.stringify(res.data.result));
      sessionStorage.setItem("viz_tool", tool);
      sessionStorage.setItem("viz_charts", JSON.stringify(Array.from(selected)));
      sessionStorage.setItem("viz_filename", fileName);
      router.push(`/dashboard/viz-dashboard?tool=${tool}&file_id=${fileId}&file_name=${encodeURIComponent(fileName)}`);
    } catch (err: any) { setError(err.message ?? "Failed"); }
    finally { setRunning(false); }
  };

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      {/* Accent glow */}
      <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center">
        <div className="w-[500px] h-[500px] rounded-full blur-[160px] opacity-8" style={{ background: accentColor }} />
      </div>

      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-6 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">← Back</button>
          <span className="text-slate-700">|</span>
          <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: accentColor }}>{meta.icon} {meta.name}</span>
        </div>
        <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Logout</button>
      </header>

      <main className="relative z-20 max-w-4xl mx-auto px-4 md:px-6 py-10">
        <div className="text-center mb-6">
          <div className="text-4xl mb-3">{meta.icon}</div>
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter text-white mb-1">{meta.name}</h1>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest">📄 {fileName}</p>
        </div>

        {/* Tiki */}
        <div className="flex items-center gap-3 justify-center mb-6">
          <style>{`@keyframes bob3{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}} @keyframes blink3{0%,90%,100%{transform:scaleY(1)}95%{transform:scaleY(0.1)}} .bob3{animation:bob3 2s ease-in-out infinite} .blink3{animation:blink3 3s ease-in-out infinite;transform-origin:center}`}</style>
          <div className="bob3">
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
              <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
              <path d="M9 10L11 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
              <path d="M19 10L17 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="9" cy="9" r="2" fill="#4ADE80"/><circle cx="19" cy="9" r="2" fill="#4ADE80"/>
              <circle cx="10" cy="17" r="3" fill="white"/><circle cx="18" cy="17" r="3" fill="white"/>
              <circle cx="10" cy="17" r="1.5" fill="black" className="blink3"/>
              <circle cx="18" cy="17" r="1.5" fill="black" className="blink3"/>
              <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="relative">
            <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0"
              style={{ borderTop:"5px solid transparent", borderBottom:"5px solid transparent", borderRight:"7px solid rgba(255,255,255,0.08)" }}/>
            <div className="px-4 py-2 rounded-2xl border border-white/10 backdrop-blur-md" style={{ background:"rgba(255,255,255,0.04)" }}>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-300">
                Select which charts to include in your dashboard!
              </p>
            </div>
          </div>
        </div>

        {/* Select all / none */}
        <div className="flex items-center justify-between mb-3 px-1">
          <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">{selected.size} of {meta.charts.length} selected</p>
          <div className="flex gap-3">
            <button onClick={() => setSelected(new Set(meta.charts.map(c => c.id)))}
              className="text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Select All</button>
            <button onClick={() => setSelected(new Set())}
              className="text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Clear All</button>
          </div>
        </div>

        {/* Chart option cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
          {meta.charts.map(chart => {
            const isSel = selected.has(chart.id);
            const isHov = hovered === chart.id;
            return (
              <button key={chart.id}
                onClick={() => toggle(chart.id)}
                onMouseEnter={() => setHovered(chart.id)}
                onMouseLeave={() => setHovered(null)}
                className="relative text-left rounded-2xl border transition-all duration-200 p-4 flex items-start gap-3"
                style={{
                  background: isSel ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.02)",
                  border: isSel ? `1px solid ${accentColor}40` : "1px solid rgba(255,255,255,0.06)",
                  backdropFilter: "blur(20px)",
                  boxShadow: isSel ? `0 0 20px ${accentColor}15, inset 0 1px 0 rgba(255,255,255,0.08)` : isHov ? "0 0 15px rgba(255,255,255,0.03)" : "none",
                }}>
                {/* Checkbox */}
                <div className="flex-shrink-0 mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-all"
                  style={{ background: isSel ? accentColor : "transparent", border: isSel ? `1px solid ${accentColor}` : "1px solid rgba(255,255,255,0.2)" }}>
                  {isSel && <span className="text-black text-[8px] font-black leading-none">✓</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-lg">{chart.icon}</span>
                    <p className={`font-black uppercase tracking-widest text-[10px] transition-colors ${isSel ? "text-white" : "text-slate-400"}`}>{chart.label}</p>
                  </div>
                  <p className="text-[9px] text-slate-600 leading-relaxed">{chart.desc}</p>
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
            className="flex-1 py-3.5 rounded-xl font-black uppercase tracking-widest text-[10px] hover:opacity-90 active:scale-[0.99] transition-all text-black disabled:opacity-30"
            style={{ background: accentColor }}>
            {running ? "Building Dashboard..." : `${meta.icon} Build ${meta.name} Dashboard (${selected.size} charts)`}
          </button>
        </div>
      </main>
    </div>
  );
}