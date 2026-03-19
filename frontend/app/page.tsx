/**
 * app/page.tsx  — PUBLIC Landing Page (no auth needed)
 * Cosmos starfield + fun sections explaining the product
 */
"use client";

import { useRef, useEffect, useState } from "react";
import Link from "next/link";

// ── Starfield canvas ──────────────────────────────────────────────────────────
const CosmosBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d")!; let raf: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize); resize();
    const stars = Array.from({ length: 500 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 1.8, speed: Math.random() * 0.04 + 0.005, opacity: Math.random(),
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

// ── Tiki mascot (inline SVG so no import needed) ──────────────────────────────
const TikiFace = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
    <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
    <path d="M9 10L11 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
    <path d="M19 10L17 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="9" cy="9" r="2" fill="#4ADE80"/>
    <circle cx="19" cy="9" r="2" fill="#4ADE80"/>
    <circle cx="10" cy="17" r="3" fill="white"/>
    <circle cx="18" cy="17" r="3" fill="white"/>
    <circle cx="10" cy="17" r="1.5" fill="black"/>
    <circle cx="18" cy="17" r="1.5" fill="black"/>
    <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

// ── Feature card ──────────────────────────────────────────────────────────────
const FeatureCard = ({
  emoji, title, desc, delay,
}: { emoji: string; title: string; desc: string; delay: string }) => (
  <div
    className="relative p-6 bg-white/3 border border-white/8 rounded-2xl backdrop-blur-sm hover:border-cyan-500/30 hover:bg-white/5 transition-all duration-300 group"
    style={{ animationDelay: delay }}
  >
    <div className="text-3xl mb-3">{emoji}</div>
    <h3 className="text-white font-black uppercase tracking-widest text-[11px] mb-2">{title}</h3>
    <p className="text-slate-400 text-[11px] leading-relaxed font-medium">{desc}</p>
    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-500/0 to-cyan-500/0 group-hover:from-cyan-500/5 group-hover:to-transparent transition-all duration-300" />
  </div>
);

// ── Step card ─────────────────────────────────────────────────────────────────
const StepCard = ({ num, title, desc }: { num: string; title: string; desc: string }) => (
  <div className="flex gap-4 items-start">
    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-black text-cyan-400 uppercase tracking-widest">
      {num}
    </div>
    <div>
      <h4 className="text-white font-black uppercase tracking-widest text-[11px] mb-1">{title}</h4>
      <p className="text-slate-500 text-[11px] leading-relaxed">{desc}</p>
    </div>
  </div>
);

// ── Main landing page ─────────────────────────────────────────────────────────
export default function LandingPage() {
  const [hovering, setHovering] = useState(false);

  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden font-sans">
      <CosmosBackground />
      <GlowingMoon />
      <DigitalSun />

      {/* ── NAV ── */}
      <nav className="relative z-20 flex items-center justify-between px-8 md:px-16 py-6 border-b border-white/5 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <TikiFace size={28} />
          <span className="text-white font-black uppercase tracking-[0.3em] text-[12px]">COSMOS</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/sign-in"
            className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white transition-colors">
            Sign In
          </Link>
          <Link href="/sign-up"
            className="text-[10px] font-black uppercase tracking-widest bg-white text-black px-5 py-2.5 rounded-xl hover:scale-[1.02] active:scale-95 transition-all">
            Get Started →
          </Link>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="relative z-20 flex flex-col items-center justify-center text-center px-6 pt-24 pb-20">

        {/* Tiki intro bubble */}
        <div className="flex items-center gap-3 mb-8 px-5 py-2.5 bg-white/5 border border-white/10 rounded-full backdrop-blur-md">
          <TikiFace size={20} />
          <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">
            Hi! I'm Tiki, your AI data analyst 🛸
          </span>
        </div>

        <h1 className="text-6xl md:text-8xl font-black uppercase tracking-tighter leading-none mb-6">
          <span className="text-white">Meet</span>
          <br />
          <span className="bg-gradient-to-r from-cyan-400 via-white to-orange-400 bg-clip-text text-transparent">
            COSMOS
          </span>
        </h1>

        <p className="text-slate-400 text-sm md:text-base max-w-xl leading-relaxed mb-3 font-medium">
          Your personal data analyst that lives in the browser.
          Upload a CSV, and COSMOS will <span className="text-white font-bold">clean it, visualize it,
          and engineer new features</span> — all without writing a single line of code.
        </p>
        <p className="text-slate-600 text-[11px] uppercase tracking-widest mb-10">
          No PhD required. No Python needed. Just your data.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 items-center">
          <Link href="/sign-up"
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
            className="px-10 py-4 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-[11px] hover:scale-[1.03] active:scale-95 transition-all shadow-xl shadow-white/10 flex items-center gap-2">
            {hovering ? "Let's go! 🚀" : "Start Analyzing Free"}
          </Link>
          <Link href="/sign-in"
            className="px-8 py-4 bg-white/5 border border-white/10 text-white rounded-2xl font-black uppercase tracking-widest text-[11px] hover:bg-white/10 transition-all">
            Already a user? Sign In
          </Link>
        </div>

        {/* Scroll hint */}
        <div className="mt-16 flex flex-col items-center gap-2 opacity-40">
          <span className="text-[9px] uppercase tracking-[0.4em] text-slate-500">Scroll to explore</span>
          <div className="w-px h-8 bg-gradient-to-b from-white/30 to-transparent" />
        </div>
      </section>

      {/* ── TIKI EXPLAINS ── */}
      <section className="relative z-20 px-6 md:px-16 py-20 max-w-4xl mx-auto">
        <div className="flex items-start gap-6 p-8 bg-white/3 border border-white/8 rounded-3xl backdrop-blur-sm">
          <div className="flex-shrink-0 hidden sm:block">
            <TikiFace size={56} />
          </div>
          <div>
            <div className="text-[9px] font-black uppercase tracking-[0.4em] text-cyan-400 mb-3">
              Tiki says 👋
            </div>
            <p className="text-white text-sm leading-relaxed mb-3">
              "Hey! I'm <span className="text-cyan-400 font-black">Tiki</span>, the little alien brain behind COSMOS.
              Think of me as that data science friend everyone wishes they had — except I never sleep,
              I don't charge by the hour, and I actually enjoy looking at your messy spreadsheets."
            </p>
            <p className="text-slate-400 text-[12px] leading-relaxed">
              "Just drop your CSV file on me. I'll tell you what's broken, what looks interesting,
              and what new features you could engineer from it. No jargon. No confusion.
              Just <span className="text-white font-bold">clear, instant insights.</span>"
            </p>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="relative z-20 px-6 md:px-16 py-20 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-[9px] font-black uppercase tracking-[0.4em] text-cyan-400 mb-3">What COSMOS does</p>
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tighter text-white">
            3 superpowers.<br />Zero code.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FeatureCard
            emoji="🧹"
            title="Data Cleaning"
            desc="Nulls filled. Duplicates removed. Column names fixed. Outliers capped. Whitespace stripped. Your data goes from chaos to clean in seconds."
            delay="0ms"
          />
          <FeatureCard
            emoji="📊"
            title="Data Visualization"
            desc="Instant summary stats, correlation matrices, histograms and value counts — all returned as JSON so your frontend can render beautiful charts."
            delay="100ms"
          />
          <FeatureCard
            emoji="⚙️"
            title="Feature Engineering"
            desc="COSMOS automatically creates ratios between columns, log-transforms skewed data, flags missing values, and builds row-level aggregations."
            delay="200ms"
          />
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="relative z-20 px-6 md:px-16 py-20 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-[9px] font-black uppercase tracking-[0.4em] text-cyan-400 mb-3">Dead simple</p>
          <h2 className="text-4xl font-black uppercase tracking-tighter text-white">How it works</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-8 bg-white/3 border border-white/8 rounded-3xl">
          <StepCard num="01" title="Create your account"
            desc="Sign up with email or Google. Free to start. No credit card." />
          <StepCard num="02" title="Upload your CSV"
            desc="Drag and drop your dataset. COSMOS stores it securely in the cloud." />
          <StepCard num="03" title="Hit Analyze"
            desc="COSMOS scans your data and suggests exactly what it needs — clean, visualize, or engineer." />
          <StepCard num="04" title="Pick your action"
            desc="Click Clean, Visualize, or Engineer. Get instant results you can actually use." />
        </div>
      </section>

      {/* ── FUN STATS ── */}
      <section className="relative z-20 px-6 md:px-16 py-20 max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { val: "14", label: "Cleaning methods" },
            { val: "0", label: "Lines of code needed" },
            { val: "∞", label: "CSV files supported" },
            { val: "1", label: "Alien mascot 🛸" },
          ].map((s) => (
            <div key={s.label} className="text-center p-6 bg-white/3 border border-white/8 rounded-2xl">
              <div className="text-4xl font-black text-white mb-1">{s.val}</div>
              <div className="text-[9px] font-black uppercase tracking-widest text-slate-500">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="relative z-20 px-6 md:px-16 py-24 text-center max-w-3xl mx-auto">
        <TikiFace size={48} />
        <h2 className="text-5xl md:text-6xl font-black uppercase tracking-tighter text-white mt-6 mb-4">
          Ready to explore<br />
          <span className="bg-gradient-to-r from-cyan-400 to-orange-400 bg-clip-text text-transparent">
            your data?
          </span>
        </h2>
        <p className="text-slate-400 text-sm mb-10">
          Join COSMOS and let Tiki handle the messy stuff.
        </p>
        <Link href="/sign-up"
          className="inline-flex items-center gap-3 px-12 py-5 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-[11px] hover:scale-[1.03] active:scale-95 transition-all shadow-2xl shadow-white/10">
          Launch Into COSMOS 🚀
        </Link>
      </section>

      {/* ── FOOTER ── */}
      <footer className="relative z-20 border-t border-white/5 px-8 md:px-16 py-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TikiFace size={18} />
          <span className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-600">COSMOS</span>
        </div>
        <p className="text-[9px] font-black uppercase tracking-widest text-slate-700">
          Built with 🛸 by Tiki
        </p>
        <div className="flex gap-6">
          <Link href="/sign-in" className="text-[9px] font-black uppercase tracking-widest text-slate-600 hover:text-white transition-colors">Sign In</Link>
          <Link href="/sign-up" className="text-[9px] font-black uppercase tracking-widest text-slate-600 hover:text-white transition-colors">Sign Up</Link>
        </div>
      </footer>
    </div>
  );
}