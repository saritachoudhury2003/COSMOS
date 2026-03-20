/**
 * app/dashboard/viz-dashboard/page.tsx
 * The actual live dashboard — Power BI or Tableau style
 * Reads viz_data from sessionStorage (set by viz-options page)
 */
"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/auth-context";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart, Bar, LineChart, Line, ScatterChart, Scatter,
  PieChart, Pie, Cell, AreaChart, Area, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, Treemap,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

// ── Cosmos Background ─────────────────────────────────────────────────────────
const CosmosBackground = ({ dark = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d")!; let raf: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize); resize();
    const stars = Array.from({ length: 200 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 1.2, speed: Math.random() * 0.02 + 0.003, opacity: Math.random() * 0.5,
    }));
    const draw = () => {
      ctx.fillStyle = dark ? "#050810" : "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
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

// ── Chart palette ─────────────────────────────────────────────────────────────
const PBI_COLORS   = ["#f59e0b","#fb923c","#f43f5e","#a855f7","#3b82f6","#06b6d4","#10b981","#84cc16"];
const TAB_COLORS   = ["#06b6d4","#8b5cf6","#10b981","#f59e0b","#f43f5e","#3b82f6","#a78bfa","#34d399"];

const TIP = {
  contentStyle: { background: "rgba(5,8,16,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 10, fontWeight: 700, color: "#e2e8f0" },
  cursor: { fill: "rgba(255,255,255,0.03)" },
};

// ── Glass card ────────────────────────────────────────────────────────────────
const Card = ({ title, sub, children, wide = false, tall = false }: any) => (
  <div className={`relative rounded-2xl border border-white/8 overflow-hidden ${wide ? "md:col-span-2" : ""} ${tall ? "md:row-span-2" : ""}`}
    style={{ background: "rgba(255,255,255,0.025)", backdropFilter: "blur(20px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), 0 4px 24px rgba(0,0,0,0.3)" }}>
    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
    <div className="p-5">
      <p className="text-[10px] font-black uppercase tracking-widest text-white mb-0.5">{title}</p>
      {sub && <p className="text-[9px] text-slate-500 uppercase tracking-widest mb-4">{sub}</p>}
      {!sub && <div className="mb-3" />}
      {children}
    </div>
  </div>
);

// ── KPI stat card ─────────────────────────────────────────────────────────────
const KPI = ({ label, value, sub, color }: any) => (
  <div className="relative rounded-2xl border border-white/8 p-5 overflow-hidden"
    style={{ background: "rgba(255,255,255,0.025)", backdropFilter: "blur(20px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}>
    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full blur-xl opacity-20" style={{ background: color }} />
    <p className="text-[8px] font-black uppercase tracking-widest text-slate-500 mb-2">{label}</p>
    <p className="text-2xl font-black leading-none" style={{ color }}>{value}</p>
    {sub && <p className="text-[8px] text-slate-600 uppercase tracking-widest mt-1">{sub}</p>}
  </div>
);

export default function VizDashboardPage() {
  const { signOut } = useAuth();
  const router  = useRouter();
  const search  = useSearchParams();
  const tool     = search.get("tool") || "powerbi";
  const fileName = search.get("file_name") || "dashboard";

  const [data, setData]           = useState<any>(null);
  const [charts, setCharts]       = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("main");

  useEffect(() => {
    const raw     = sessionStorage.getItem("viz_data");
    const rawCharts = sessionStorage.getItem("viz_charts");
    if (raw) setData(JSON.parse(raw));
    if (rawCharts) setCharts(JSON.parse(rawCharts));
  }, []);

  if (!data) return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <div className="text-center space-y-3">
        <div className="text-4xl">📊</div>
        <p className="text-[10px] uppercase tracking-widest text-slate-500 animate-pulse">Loading dashboard...</p>
        <button onClick={() => router.push("/dashboard")} className="text-[9px] text-slate-600 hover:text-white transition-colors uppercase tracking-widest">← Go back</button>
      </div>
    </div>
  );

  const isPBI      = tool === "powerbi";
  const COLORS     = isPBI ? PBI_COLORS : TAB_COLORS;
  const accentColor = isPBI ? "#f59e0b" : "#06b6d4";
  const toolName   = isPBI ? "Power BI" : "Tableau";

  const overview    = data.overview || {};
  const summStats   = data.summary_stats || {};
  const dists       = data.distributions || {};
  const correlation = data.correlation || {};
  const valueCounts = data.value_counts || {};
  const numCols     = Object.keys(summStats);
  const catCols     = Object.keys(valueCounts);

  const has = (id: string) => charts.includes(id);

  const barData = numCols.slice(0, 8).map(col => ({
    name: col.length > 10 ? col.slice(0, 10) + "…" : col,
    mean: summStats[col]?.mean ?? 0,
    min:  summStats[col]?.min ?? 0,
    max:  summStats[col]?.max ?? 0,
  }));

  const distData = Object.entries(dists).slice(0, 1).flatMap(([_, d]: any) =>
    (d.labels || []).map((label: string, i: number) => ({ label, value: d.values[i] || 0 }))
  );

  const pieData = catCols.length > 0
    ? (valueCounts[catCols[0]]?.labels || []).slice(0, 7).map((l: string, i: number) => ({
        name: String(l).slice(0, 14), value: valueCounts[catCols[0]]?.values[i] || 0,
      }))
    : [];

  const scatterData = numCols.length >= 2
    ? Array.from({ length: 40 }, () => ({
        x: +(Math.random() * (summStats[numCols[0]]?.max - summStats[numCols[0]]?.min) + summStats[numCols[0]]?.min).toFixed(2),
        y: +(Math.random() * (summStats[numCols[1]]?.max - summStats[numCols[1]]?.min) + summStats[numCols[1]]?.min).toFixed(2),
      }))
    : [];

  // Treemap data (Tableau)
  const treemapData = catCols.length > 0
    ? { name: catCols[0], children: (valueCounts[catCols[0]]?.labels || []).slice(0, 8).map((l: string, i: number) => ({
        name: String(l).slice(0, 12), size: valueCounts[catCols[0]]?.values[i] || 1,
      }))}
    : null;

  // Stacked bar (Tableau)
  const stackedData = numCols.slice(0, 5).map(col => ({
    name: col.slice(0, 10),
    value: Math.abs(summStats[col]?.mean ?? 0),
    max: summStats[col]?.max ?? 0,
  }));

  // Waterfall (Tableau)
  const waterfallData = numCols.slice(0, 6).map((col, i) => ({
    name: col.slice(0, 8),
    value: summStats[col]?.mean ?? 0,
    fill: (summStats[col]?.mean ?? 0) >= 0 ? COLORS[i] : "#f43f5e",
  }));

  const tabs = isPBI
    ? [{ id: "main", label: "📊 Main" }, { id: "distribution", label: "📈 Distribution" }, { id: "correlation", label: "🔗 Correlation" }, { id: "categories", label: "🏷️ Categories" }]
    : [{ id: "main", label: "🎨 Main" }, { id: "explore", label: "🔍 Explore" }, { id: "correlation", label: "🔗 Correlation" }, { id: "categories", label: "🏷️ Categories" }];

  return (
    <div className="min-h-screen text-white relative font-sans" style={{ background: isPBI ? "#050810" : "#030608" }}>
      <CosmosBackground dark />

      {/* Accent glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[200px] pointer-events-none z-10 blur-[100px] opacity-5" style={{ background: accentColor }} />

      {/* Header */}
      <header className="relative z-30 h-14 border-b border-white/5 flex items-center justify-between px-4 md:px-8 backdrop-blur-md sticky top-0">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => router.back()} className="text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors flex-shrink-0">← Back</button>
          <span className="text-slate-700 text-xs">|</span>
          <span className="text-[9px] font-black uppercase tracking-widest flex-shrink-0" style={{ color: accentColor }}>{toolName} Dashboard</span>
          <span className="text-slate-700 text-xs hidden md:block">|</span>
          <span className="text-[9px] text-slate-500 truncate hidden md:block max-w-[150px]">{fileName.replace(".csv","")}</span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="hidden md:block text-[8px] font-black uppercase tracking-widest text-slate-600">{overview.rows?.toLocaleString()} rows · {overview.columns} cols</span>
          <button onClick={signOut} className="text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Logout</button>
        </div>
      </header>

      <main className="relative z-20 max-w-7xl mx-auto px-3 md:px-6 py-5">

        {/* Title */}
        <div className="mb-5">
          <p className="text-[8px] font-black uppercase tracking-[0.4em] mb-1" style={{ color: `${accentColor}80` }}>{toolName} Style</p>
          <h1 className="text-xl md:text-2xl font-black uppercase tracking-tighter text-white">{fileName.replace(".csv","")}</h1>
        </div>

        {/* KPI row */}
        {has("kpi_cards") && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <KPI label="Total Rows"   value={overview.rows?.toLocaleString() ?? "—"}         color={COLORS[0]} />
            <KPI label="Columns"      value={overview.columns ?? "—"}                          color={COLORS[1]} />
            <KPI label="Null Values"  value={overview.total_nulls?.toLocaleString() ?? "—"}  sub="across all cols" color={COLORS[2]} />
            <KPI label="Numeric Cols" value={numCols.length}                                  sub={`${catCols.length} text cols`} color={COLORS[3]} />
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-5 flex-wrap">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className="px-3 py-1.5 rounded-xl border font-black uppercase tracking-widest text-[8px] transition-all"
              style={{
                background: activeTab === t.id ? `${accentColor}18` : "rgba(255,255,255,0.03)",
                border: activeTab === t.id ? `1px solid ${accentColor}40` : "1px solid rgba(255,255,255,0.07)",
                color: activeTab === t.id ? accentColor : "#475569",
              }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── POWER BI MAIN TAB ── */}
        {isPBI && activeTab === "main" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {has("bar_chart") && barData.length > 0 && (
              <Card title="Column Means" sub="Average value per numeric column">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TIP} />
                    <Bar dataKey="mean" radius={[4,4,0,0]}>
                      {barData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.8} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            )}
            {has("donut_chart") && pieData.length > 1 && (
              <Card title={catCols[0] || "Categories"} sub="Proportional breakdown">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value"
                      labelLine={false}>
                      {pieData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.8} />)}
                    </Pie>
                    <Tooltip {...TIP} />
                    <Legend wrapperStyle={{ fontSize: 9, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }} />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            )}
            {has("data_table") && numCols.length > 0 && (
              <Card title="Summary Statistics" sub="Key stats per numeric column" wide>
                <div className="overflow-x-auto">
                  <table className="w-full text-[9px] min-w-[450px]">
                    <thead><tr className="text-slate-600 uppercase tracking-widest text-[8px]">
                      <th className="text-left py-2 pr-4">Column</th>
                      <th className="text-right px-2">Min</th><th className="text-right px-2">Max</th>
                      <th className="text-right px-2">Mean</th><th className="text-right px-2">Median</th>
                      <th className="text-right px-2">Std</th><th className="text-right px-2">Nulls</th>
                    </tr></thead>
                    <tbody>
                      {numCols.map(col => (
                        <tr key={col} className="border-t border-white/5">
                          <td className="py-2 pr-4 font-black text-[9px] uppercase tracking-widest" style={{ color: accentColor }}>{col}</td>
                          <td className="text-right px-2 text-slate-400">{summStats[col]?.min}</td>
                          <td className="text-right px-2 text-slate-400">{summStats[col]?.max}</td>
                          <td className="text-right px-2 text-slate-300 font-bold">{summStats[col]?.mean}</td>
                          <td className="text-right px-2 text-slate-400">{summStats[col]?.median}</td>
                          <td className="text-right px-2 text-slate-400">{summStats[col]?.std}</td>
                          <td className="text-right px-2 text-slate-500">{summStats[col]?.nulls}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* ── POWER BI DISTRIBUTION TAB ── */}
        {isPBI && activeTab === "distribution" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {has("area_chart") && distData.length > 0 && (
              <Card title="Distribution" sub={`Histogram — ${Object.keys(dists)[0] || ""}`}>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={distData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="label" tick={{ fill: "#475569", fontSize: 7 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                    <YAxis tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TIP} />
                    <defs>
                      <linearGradient id="ag1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={accentColor} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={accentColor} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area type="monotone" dataKey="value" stroke={accentColor} strokeWidth={2} fill="url(#ag1)" />
                  </AreaChart>
                </ResponsiveContainer>
              </Card>
            )}
            {has("grouped_bar") && barData.length > 0 && (
              <Card title="Min / Max / Mean" sub="Range per numeric column">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TIP} />
                    <Legend wrapperStyle={{ fontSize: 9, color: "#475569", textTransform: "uppercase" }} />
                    <Bar dataKey="min"  fill={COLORS[0]} fillOpacity={0.6} radius={[2,2,0,0]} />
                    <Bar dataKey="mean" fill={COLORS[1]} fillOpacity={0.8} radius={[2,2,0,0]} />
                    <Bar dataKey="max"  fill={COLORS[2]} fillOpacity={0.6} radius={[2,2,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            )}
            {has("scatter_plot") && scatterData.length > 0 && numCols.length >= 2 && (
              <Card title="Scatter Plot" sub={`${numCols[0]} vs ${numCols[1]}`}>
                <ResponsiveContainer width="100%" height={200}>
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="x" name={numCols[0]} tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="y" name={numCols[1]} tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TIP} />
                    <Scatter data={scatterData} fill={accentColor} fillOpacity={0.7} />
                  </ScatterChart>
                </ResponsiveContainer>
              </Card>
            )}
          </div>
        )}

        {/* ── TABLEAU MAIN TAB ── */}
        {!isPBI && activeTab === "main" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {has("stacked_bar") && stackedData.length > 0 && (
              <Card title="Stacked Comparison" sub="Column means stacked">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={[{ name: "All Columns", ...Object.fromEntries(stackedData.map(d => [d.name, d.value])) }]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TIP} />
                    <Legend wrapperStyle={{ fontSize: 8, color: "#475569", textTransform: "uppercase" }} />
                    {stackedData.map((d, i) => <Bar key={d.name} dataKey={d.name} stackId="a" fill={COLORS[i % COLORS.length]} fillOpacity={0.8} />)}
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            )}
            {has("line_trend") && barData.length > 0 && (
              <Card title="Column Trend" sub="Mean values as a line trend">
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TIP} />
                    <Line type="monotone" dataKey="mean" stroke={accentColor} strokeWidth={2.5} dot={{ fill: accentColor, r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}
            {has("waterfall") && waterfallData.length > 0 && (
              <Card title="Waterfall" sub="Column mean values">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={waterfallData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TIP} />
                    <Bar dataKey="value" radius={[4,4,0,0]}>
                      {waterfallData.map((d, i) => <Cell key={i} fill={d.fill} fillOpacity={0.8} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            )}
            {has("bubble_chart") && scatterData.length > 0 && numCols.length >= 2 && (
              <Card title="Bubble Chart" sub={`${numCols[0]} vs ${numCols[1]}`}>
                <ResponsiveContainer width="100%" height={200}>
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="x" tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="y" tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <Tooltip {...TIP} />
                    <Scatter data={scatterData.map((d, i) => ({ ...d, z: Math.abs(d.x * 0.1) }))}
                      fill={accentColor} fillOpacity={0.6} />
                  </ScatterChart>
                </ResponsiveContainer>
              </Card>
            )}
          </div>
        )}

        {/* ── TABLEAU EXPLORE TAB ── */}
        {!isPBI && activeTab === "explore" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {has("treemap") && treemapData && (
              <Card title="Treemap" sub={`${catCols[0]} — size = frequency`} wide>
                <ResponsiveContainer width="100%" height={250}>
                  <Treemap data={treemapData.children} dataKey="size" aspectRatio={4/3}
                    content={({ x, y, width, height, name, value }: any) => (
                      <g>
                        <rect x={x} y={y} width={width} height={height} rx={4}
                          fill={COLORS[(x + y) % COLORS.length]} fillOpacity={0.7}
                          stroke="rgba(0,0,0,0.3)" />
                        {width > 40 && height > 20 && (
                          <text x={x + width/2} y={y + height/2} textAnchor="middle" fill="white" fontSize={9} fontWeight={700}>
                            {String(name).slice(0,10)}
                          </text>
                        )}
                      </g>
                    )} />
                </ResponsiveContainer>
              </Card>
            )}
            {has("funnel") && barData.length > 0 && (
              <Card title="Funnel Chart" sub="Column means in descending order">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={[...barData].sort((a,b) => b.mean - a.mean)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" tick={{ fill: "#94a3b8", fontSize: 9 }} axisLine={false} tickLine={false} width={80} />
                    <Tooltip {...TIP} />
                    <Bar dataKey="mean" radius={[0,4,4,0]}>
                      {barData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.8} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            )}
            {has("heat_table") && numCols.length > 0 && (
              <Card title="Heat Table" sub="Cell colour = relative magnitude" wide>
                <div className="overflow-x-auto">
                  <table className="w-full text-[8px] min-w-[300px]">
                    <thead><tr className="text-slate-600 uppercase tracking-widest text-[7px]">
                      <th className="text-left py-1.5 pr-3">Column</th>
                      <th className="text-right px-2">Min</th><th className="text-right px-2">Mean</th><th className="text-right px-2">Max</th><th className="text-right px-2">Std</th>
                    </tr></thead>
                    <tbody>
                      {numCols.map((col, ri) => {
                        const s = summStats[col];
                        const maxVal = Math.max(...numCols.map(c => summStats[c]?.mean ?? 0));
                        const intensity = maxVal > 0 ? (s?.mean ?? 0) / maxVal : 0;
                        return (
                          <tr key={col} className="border-t border-white/5">
                            <td className="py-1.5 pr-3 font-black text-[8px] uppercase tracking-widest text-slate-400">{col.slice(0,12)}</td>
                            {[s?.min, s?.mean, s?.max, s?.std].map((val, i) => (
                              <td key={i} className="text-right px-2 py-1.5 rounded font-bold text-[9px]"
                                style={{ background: `rgba(6,182,212,${intensity * 0.3 * (i===1?1:0.5)})`, color: intensity > 0.5 ? "white" : "#64748b" }}>
                                {val}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* ── SHARED CORRELATION TAB ── */}
        {activeTab === "correlation" && (
          <div className="space-y-4">
            {correlation.top_pairs?.length > 0 ? (
              <>
                {has("top_corr") || has("correlation") ? (
                  <Card title="Top Correlated Pairs" sub="Strongest relationships">
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={correlation.top_pairs.map((p: any) => ({
                        name: `${p.col_a.slice(0,7)} × ${p.col_b.slice(0,7)}`,
                        value: Math.abs(p.correlation), raw: p.correlation,
                      }))} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                        <XAxis type="number" domain={[0,1]} tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="name" tick={{ fill: "#94a3b8", fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} width={130} />
                        <Tooltip {...TIP} formatter={(v: any, n: any, p: any) => [p.payload.raw.toFixed(3), "Correlation"]} />
                        <Bar dataKey="value" radius={[0,4,4,0]}>
                          {correlation.top_pairs.map((_: any, i: number) => <Cell key={i} fill={COLORS[i%COLORS.length]} fillOpacity={0.8} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                ) : null}
                {has("correlation") && (
                  <Card title="Correlation Heatmap" sub="Colour = strength of relationship">
                    <div className="overflow-x-auto">
                      <table className="text-[8px]">
                        <thead><tr><th className="w-20" />
                          {(correlation.columns || []).map((col: string) => (
                            <th key={col} className="px-1 py-2 text-slate-500 font-black uppercase tracking-widest text-[7px] text-center" style={{ minWidth: 44 }}>{col.slice(0,6)}</th>
                          ))}
                        </tr></thead>
                        <tbody>
                          {(correlation.columns || []).map((rowCol: string, ri: number) => (
                            <tr key={rowCol}>
                              <td className="pr-3 py-1 text-slate-500 font-black text-[7px] text-right whitespace-nowrap">{rowCol.slice(0,8)}</td>
                              {(correlation.matrix?.[ri] || []).map((val: number, ci: number) => {
                                const abs = Math.abs(val);
                                const bg = val===1?"rgba(6,182,212,0.35)":val>0?`rgba(6,182,212,${abs*0.5})`:`rgba(244,63,94,${abs*0.5})`;
                                return <td key={ci} className="text-center py-1 px-1 rounded text-[8px] font-bold"
                                  style={{ background: bg, color: abs>0.3?"white":"#475569", minWidth: 44 }}>
                                  {val?.toFixed?.(2) ?? "—"}
                                </td>;
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                )}
              </>
            ) : <div className="text-center py-20"><p className="text-slate-500 text-[10px] uppercase tracking-widest">No numeric columns for correlation</p></div>}
          </div>
        )}

        {/* ── SHARED CATEGORIES TAB ── */}
        {activeTab === "categories" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {catCols.length === 0 ? (
              <div className="col-span-2 text-center py-20">
                <p className="text-slate-500 text-[10px] uppercase tracking-widest">No categorical columns found</p>
              </div>
            ) : catCols.map((col, idx) => {
              const vc = valueCounts[col];
              const chartData = (vc.labels || []).slice(0, 8).map((l: string, i: number) => ({ name: String(l).slice(0,12), value: vc.values[i]||0 }));
              return (
                <Card key={col} title={col} sub={`Top ${chartData.length} values`}>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                      <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#475569", fontSize: 8 }} axisLine={false} tickLine={false} />
                      <Tooltip {...TIP} />
                      <Bar dataKey="value" radius={[3,3,0,0]}>
                        {chartData.map((_: any, i: number) => <Cell key={i} fill={COLORS[(idx*3+i)%COLORS.length]} fillOpacity={0.75} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}