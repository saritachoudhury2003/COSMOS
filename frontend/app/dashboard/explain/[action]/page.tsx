/**
 * app/dashboard/explain/[action]/page.tsx
 * Explains what each action is BEFORE showing options
 * Flow: analyze → explain/clean → process/clean
 */
"use client";

import { useRef, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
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
    <div className="absolute inset-[100px] rounded-full bg-gradient-to-tr from-slate-900 via-slate-800 to-slate-400 shadow-[inset_-25px_25px_50px_rgba(255,255,255,0.1),0_0_40px_rgba(148,163,184,0.2)] border border-white/5" />
  </div>
);

const DigitalSun = () => (
  <div className="fixed -bottom-[150px] -left-[150px] w-[600px] h-[600px] z-10 pointer-events-none">
    <div className="absolute inset-0 rounded-full bg-orange-600/20 blur-[120px] animate-pulse" />
    <div className="absolute inset-[150px] rounded-full bg-gradient-to-bl from-yellow-300 via-orange-500 to-red-600 shadow-[0_0_80px_rgba(249,115,22,0.3)]" />
  </div>
);

// ── Content per action ────────────────────────────────────────────────────────
const CONTENT: Record<string, {
  emoji: string;
  title: string;
  tagline: string;
  color: string;
  what: string;
  why: string;
  when: string;
  we_provide: { icon: string; title: string; desc: string }[];
  before_after: { before: string; after: string }[];
  fun_fact: string;
}> = {
  clean: {
    emoji: "🧹",
    title: "Data Cleaning",
    tagline: "Turn chaos into clarity",
    color: "#10b981",
    what: "Data cleaning is the process of detecting and fixing errors, inconsistencies, and missing values in your dataset. Think of it like cleaning your room — you find what doesn't belong, fix what's broken, and organize everything neatly.",
    why: "Dirty data leads to wrong conclusions. If your dataset has missing values, duplicates, or wrong data types, any analysis you run on it will give you unreliable results. Garbage in, garbage out.",
    when: "Use data cleaning FIRST before doing anything else with your data. It's always step 1 in any data science project.",
    we_provide: [
      { icon: "🗑️", title: "Remove Duplicates",       desc: "Find and delete identical rows that snuck into your dataset" },
      { icon: "❓", title: "Fill Missing Values",      desc: "Numeric columns get filled with mean/median, text columns get mode" },
      { icon: "🔤", title: "Fix Column Names",         desc: "Convert messy names like 'First Name' to clean snake_case: first_name" },
      { icon: "🔧", title: "Fix Data Types",           desc: "Columns stored as text but containing numbers get properly converted" },
      { icon: "📉", title: "Remove Outliers",          desc: "Extreme values get capped using the IQR method so they don't skew results" },
      { icon: "📏", title: "Normalize Numbers",        desc: "Add Z-score scaled columns so all numeric data is on the same scale" },
      { icon: "🏷️", title: "Encode Categories",        desc: "Convert text categories to numbers so ML models can understand them" },
    ],
    before_after: [
      { before: "Column 'First Name ' has spaces",     after: "Column 'first_name' is clean" },
      { before: "Age column has 23 null values",       after: "Nulls filled with median age" },
      { before: "150 duplicate rows",                  after: "Duplicates removed" },
      { before: "Salary column stored as text",        after: "Salary converted to number" },
    ],
    fun_fact: "Data scientists spend up to 80% of their time cleaning data. We do it in seconds.",
  },
  visualize: {
    emoji: "📊",
    title: "Data Visualization",
    tagline: "See the story inside your data",
    color: "#06b6d4",
    what: "Data visualization transforms raw numbers into charts, graphs and statistics that humans can actually understand. Instead of staring at rows of numbers, you see patterns, trends and relationships instantly.",
    why: "The human brain processes visuals 60,000x faster than text. A chart that shows a correlation between two columns tells you more in 1 second than reading 1000 rows ever could.",
    when: "Use visualization AFTER cleaning your data. It helps you understand what your data looks like before building models or making decisions.",
    we_provide: [
      { icon: "📋", title: "Summary Statistics",      desc: "Min, max, mean, median, standard deviation for every numeric column" },
      { icon: "📊", title: "Histograms",              desc: "See how values are distributed — is your data normal, skewed or bimodal?" },
      { icon: "🔗", title: "Correlation Matrix",      desc: "Discover which columns move together — critical for feature selection" },
      { icon: "🏆", title: "Top Correlations",        desc: "The 5 strongest relationships in your dataset highlighted automatically" },
      { icon: "🏷️", title: "Value Counts",            desc: "For text columns — see how many times each category appears" },
      { icon: "📉", title: "Skewness Detection",      desc: "Find columns that are skewed and might need log transformation" },
    ],
    before_after: [
      { before: "You have no idea what your data looks like",  after: "Every column visualized with stats" },
      { before: "Can't tell if columns are related",           after: "Correlation matrix shows relationships" },
      { before: "Don't know value distribution",               after: "Histograms show the spread" },
      { before: "Text columns are a mystery",                  after: "Value counts show top categories" },
    ],
    fun_fact: "Our visualization generates a full Power BI-style dashboard from your CSV in under 3 seconds.",
  },
  engineer: {
    emoji: "⚙️",
    title: "Feature Engineering",
    tagline: "Create features that didn't exist",
    color: "#f59e0b",
    what: "Feature engineering is the art of creating new, more powerful columns from your existing data. You're not adding new data — you're extracting hidden information that was always there but never made explicit.",
    why: "Raw data rarely contains the best features for analysis or ML. A price column and an area column are fine alone, but price_per_sqft tells a much richer story. Feature engineering is what separates good models from great ones.",
    when: "Use feature engineering AFTER cleaning. It's the step where data scientists get creative and often see the biggest improvements in model performance.",
    we_provide: [
      { icon: "➗", title: "Ratio Features",          desc: "Divide columns by each other — e.g. salary/age, price/area, revenue/employees" },
      { icon: "📉", title: "Log Transforms",          desc: "Apply log to skewed columns like income or price to normalize distribution" },
      { icon: "➕", title: "Row Aggregations",        desc: "Sum and mean across all numeric columns per row — creates a 'total score'" },
      { icon: "🚩", title: "Missing Value Flags",     desc: "Create binary columns: was this value missing? Can be predictive itself" },
      { icon: "🔢", title: "Polynomial Features",     desc: "Square important numeric columns to capture non-linear relationships" },
      { icon: "🔗", title: "Interaction Terms",       desc: "Multiply pairs of columns together to capture combined effects" },
    ],
    before_after: [
      { before: "You have 'price' and 'bedrooms'",    after: "New feature: price_per_bedroom" },
      { before: "Income column is very skewed",       after: "log_income is normally distributed" },
      { before: "10 numeric columns",                 after: "25+ engineered features added" },
      { before: "Age has 5 nulls",                   after: "is_age_missing flag column created" },
    ],
    fun_fact: "In Kaggle competitions, the winning solution almost always uses creative feature engineering, not a fancier model.",
  },
};

export default function ExplainPage() {
  const router = useRouter();
  const params = useParams();
  const search = useSearchParams();
  const { signOut } = useAuth();

  const action   = params?.action as string;
  const fileId   = search.get("file_id") || "";
  const fileName = search.get("file_name") || "your file";

  const content = CONTENT[action];
  if (!content) { router.push("/dashboard"); return null; }

  // Visualization goes to tool picker (Power BI vs Tableau)
  // Clean and Engineer go directly to options page
  const nextUrl = action === "visualize"
    ? `/dashboard/viz-tool?file_id=${fileId}&file_name=${encodeURIComponent(fileName)}`
    : `/dashboard/process/${action}?file_id=${fileId}&file_name=${encodeURIComponent(fileName)}`;
  const accentColor = content.color;

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      {/* Accent glow matching the action color */}
      <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center">
        <div className="w-[600px] h-[600px] rounded-full blur-[160px] opacity-10" style={{ background: accentColor }} />
      </div>

      {/* Header */}
      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-6 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()}
            className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">← Back</button>
          <span className="text-slate-700">|</span>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{content.emoji} {content.title}</span>
        </div>
        <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">Logout</button>
      </header>

      <main className="relative z-20 max-w-4xl mx-auto px-4 md:px-6 py-10 space-y-8">

        {/* Hero */}
        <div className="text-center">
          <div className="text-6xl mb-4">{content.emoji}</div>
          <p className="text-[9px] font-black uppercase tracking-[0.5em] mb-2" style={{ color: accentColor }}>
            {content.tagline}
          </p>
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter text-white mb-3">
            {content.title}
          </h1>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/3">
            <span className="text-sm">📄</span>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{fileName}</span>
          </div>
        </div>

        {/* What / Why / When — 3 glass cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "What is it?", text: content.what,  icon: "🤔" },
            { label: "Why do it?",  text: content.why,   icon: "💡" },
            { label: "When?",       text: content.when,  icon: "⏰" },
          ].map(card => (
            <div key={card.label} className="relative rounded-2xl border border-white/8 p-5 overflow-hidden"
              style={{ background: "rgba(255,255,255,0.03)", backdropFilter: "blur(20px)" }}>
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
              <div className="text-2xl mb-3">{card.icon}</div>
              <p className="text-[9px] font-black uppercase tracking-widest mb-2" style={{ color: accentColor }}>{card.label}</p>
              <p className="text-[10px] text-slate-400 leading-relaxed">{card.text}</p>
            </div>
          ))}
        </div>

        {/* What we provide */}
        <div className="relative rounded-2xl border border-white/8 overflow-hidden"
          style={{ background: "rgba(255,255,255,0.025)", backdropFilter: "blur(20px)" }}>
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          {/* Subtle accent glow top */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-20 blur-[40px] opacity-20 rounded-full"
            style={{ background: accentColor }} />
          <div className="p-6">
            <p className="text-[9px] font-black uppercase tracking-[0.4em] mb-5" style={{ color: accentColor }}>
              What COSMOS provides
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {content.we_provide.map(item => (
                <div key={item.title} className="flex items-start gap-3 p-3 rounded-xl border border-white/5 bg-white/2">
                  <span className="text-xl flex-shrink-0">{item.icon}</span>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-white mb-0.5">{item.title}</p>
                    <p className="text-[9px] text-slate-500 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Before → After */}
        <div className="relative rounded-2xl border border-white/8 overflow-hidden p-6"
          style={{ background: "rgba(255,255,255,0.025)", backdropFilter: "blur(20px)" }}>
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <p className="text-[9px] font-black uppercase tracking-[0.4em] text-slate-500 mb-5">Before → After</p>
          <div className="space-y-3">
            {content.before_after.map((item, i) => (
              <div key={i} className="flex items-center gap-3 flex-wrap">
                <div className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-red-500/8 border border-red-500/15">
                  <p className="text-[9px] text-red-400 font-bold">✗ {item.before}</p>
                </div>
                <span className="text-slate-600 text-sm flex-shrink-0">→</span>
                <div className="flex-1 min-w-0 px-3 py-2 rounded-xl border" style={{ background: `${accentColor}10`, borderColor: `${accentColor}25` }}>
                  <p className="text-[9px] font-bold" style={{ color: accentColor }}>✓ {item.after}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Fun fact */}
        <div className="relative rounded-2xl border p-5 text-center overflow-hidden"
          style={{ background: `${accentColor}08`, borderColor: `${accentColor}20`, backdropFilter: "blur(20px)" }}>
          <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accentColor}30, transparent)` }} />
          <p className="text-2xl mb-2">💫</p>
          <p className="text-[9px] font-black uppercase tracking-[0.3em] mb-2" style={{ color: accentColor }}>Fun Fact</p>
          <p className="text-[11px] text-slate-300 font-medium leading-relaxed">{content.fun_fact}</p>
        </div>

        {/* CTA */}
        <div className="flex gap-3 pb-6">
          <button onClick={() => router.back()}
            className="px-6 py-4 border border-white/8 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[9px] hover:text-white hover:border-white/15 transition-all">
            ← Back
          </button>
          <button onClick={() => router.push(nextUrl)}
            className="flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-[11px] hover:opacity-90 active:scale-[0.99] transition-all text-black"
            style={{ background: accentColor }}>
            {content.emoji} Let's {content.title} My Data →
          </button>
        </div>
      </main>
    </div>
  );
}