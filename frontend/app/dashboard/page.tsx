/**
 * app/dashboard/page.tsx — Final
 * - Comic-style speech bubble for Tiki
 * - Fully responsive (mobile + tablet + desktop)
 * - Redirects to /dashboard/analyze after upload
 */
"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import apiClient from "@/lib/api-client";

// ── Background ────────────────────────────────────────────────────────────────
const CosmosBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d")!; let raf: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize); resize();
    const stars = Array.from({ length: 300 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 1.4, speed: Math.random() * 0.04 + 0.005, opacity: Math.random(),
    }));
    const particles = Array.from({ length: 15 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 2 + 0.5, speedX: (Math.random() - 0.5) * 0.2,
      speedY: (Math.random() - 0.5) * 0.2, opacity: Math.random() * 0.25 + 0.05,
    }));
    let t = 0;
    const draw = () => {
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      const cg = ctx.createRadialGradient(canvas.width*.5,canvas.height*.5,0,canvas.width*.5,canvas.height*.5,300);
      cg.addColorStop(0,`rgba(6,182,212,${0.02+Math.sin(t*0.01)*0.008})`);
      cg.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=cg; ctx.fillRect(0,0,canvas.width,canvas.height);
      stars.forEach(s => {
        ctx.fillStyle=`rgba(255,255,255,${s.opacity})`; ctx.beginPath();
        ctx.arc(s.x,s.y,s.size,0,Math.PI*2); ctx.fill();
        s.y+=s.speed; if(s.y>canvas.height) s.y=0;
      });
      particles.forEach(p => {
        ctx.fillStyle=`rgba(6,182,212,${p.opacity})`; ctx.beginPath();
        ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill();
        p.x+=p.speedX; p.y+=p.speedY;
        if(p.x<0)p.x=canvas.width; if(p.x>canvas.width)p.x=0;
        if(p.y<0)p.y=canvas.height; if(p.y>canvas.height)p.y=0;
      });
      t++; raf=requestAnimationFrame(draw);
    };
    draw();
    return()=>{ cancelAnimationFrame(raf); window.removeEventListener("resize",resize); };
  },[]);
  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0"/>;
};

const GlowingMoon = () => (
  <div className="fixed -top-[100px] -right-[100px] w-[400px] h-[400px] md:w-[500px] md:h-[500px] z-10 pointer-events-none">
    <div className="absolute inset-0 rounded-full bg-blue-400/10 blur-[100px] animate-pulse"/>
    <div className="absolute inset-[100px] rounded-full bg-gradient-to-tr from-slate-900 via-slate-800 to-slate-400 shadow-[inset_-25px_25px_50px_rgba(255,255,255,0.1),0_0_40px_rgba(148,163,184,0.2)] border border-white/5"/>
  </div>
);

const DigitalSun = () => (
  <div className="fixed -bottom-[120px] -left-[120px] w-[400px] h-[400px] md:-bottom-[150px] md:-left-[150px] md:w-[600px] md:h-[600px] z-10 pointer-events-none">
    <div className="absolute inset-0 rounded-full bg-orange-600/20 blur-[120px] animate-pulse"/>
    <div className="absolute inset-[120px] md:inset-[150px] rounded-full bg-gradient-to-bl from-yellow-300 via-orange-500 to-red-600 shadow-[0_0_80px_rgba(249,115,22,0.3)]"/>
  </div>
);

// ── Tiki with COMIC speech bubble ─────────────────────────────────────────────
const TikiComic = ({ message }: { message: string }) => (
  <div className="flex items-center gap-3 mb-4">
    <style>{`
      @keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
      @keyframes blink{0%,88%,100%{transform:scaleY(1)}94%{transform:scaleY(0.08)}}
      .tiki-bob{animation:bob 2s ease-in-out infinite}
      .tiki-eye{animation:blink 3.5s ease-in-out infinite;transform-origin:center}
    `}</style>

    {/* Tiki — exact original */}
    <div className="tiki-bob flex-shrink-0">
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
        <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
        <path d="M9 10L11 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
        <path d="M19 10L17 13" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round"/>
        <circle cx="9" cy="9" r="2" fill="#4ADE80"/>
        <circle cx="19" cy="9" r="2" fill="#4ADE80"/>
        <circle cx="10" cy="17" r="3" fill="white"/>
        <circle cx="18" cy="17" r="3" fill="white"/>
        <circle cx="10" cy="17" r="1.5" fill="black" className="tiki-eye"/>
        <circle cx="18" cy="17" r="1.5" fill="black" className="tiki-eye"/>
        <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    </div>

    {/* Comic speech bubble — tail points LEFT toward Tiki */}
    <div className="relative">
      {/* Bubble tail */}
      <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0"
        style={{
          borderTop: "6px solid transparent",
          borderBottom: "6px solid transparent",
          borderRight: "8px solid rgba(6,182,212,0.3)",
        }}
      />
      <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-0 h-0"
        style={{
          borderTop: "5px solid transparent",
          borderBottom: "5px solid transparent",
          borderRight: "7px solid #020c14",
        }}
      />
      {/* Bubble body */}
      <div className="px-4 py-2 rounded-2xl border border-cyan-400/30 text-left"
        style={{ background: "#020c14", boxShadow: "0 0 20px rgba(6,182,212,0.1)" }}>
        <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-cyan-300 whitespace-nowrap">
          {message}
        </p>
      </div>
    </div>
  </div>
);

// ── Profile dropdown ──────────────────────────────────────────────────────────
function ProfileDropdown() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [open, setOpen]         = useState(false);
  const [view, setView]         = useState<"menu"|"pw"|"profile">("menu");
  const [curPw, setCurPw]       = useState(""); const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg]       = useState(""); const [pwLoad, setPwLoad] = useState(false);
  const [name, setName]         = useState(user?.name||""); const [email, setEmail] = useState(user?.email||"");
  const [pMsg, setPMsg]         = useState(""); const [pLoad, setPLoad] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(()=>{
    const h=(e:MouseEvent)=>{ if(ref.current&&!ref.current.contains(e.target as Node)){setOpen(false);setView("menu");} };
    document.addEventListener("mousedown",h); return()=>document.removeEventListener("mousedown",h);
  },[]);

  const inp = "w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3.5 text-[10px] font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 tracking-widest transition-all";

  const handlePw=async(e:React.FormEvent)=>{ e.preventDefault();setPwMsg("");setPwLoad(true);
    try{ await apiClient.post("/auth/change-password",{current_password:curPw,new_password:newPw});
      setPwMsg("✅ Updated!"); setCurPw("");setNewPw(""); setTimeout(()=>{setView("menu");setOpen(false);setPwMsg("");},2000);
    }catch(err:any){setPwMsg("❌ "+(err.message??"Failed"));}finally{setPwLoad(false);} };

  const handleProfile=async(e:React.FormEvent)=>{ e.preventDefault();setPMsg("");setPLoad(true);
    try{ await apiClient.put("/auth/profile",{name,email});
      setPMsg("✅ Updated!"); setTimeout(()=>{setView("menu");setOpen(false);setPMsg("");},2000);
    }catch(err:any){setPMsg("❌ "+(err.message??"Failed"));}finally{setPLoad(false);} };

  const initials=(user?.name||user?.email||"?").split(" ").map((w:string)=>w[0]).join("").toUpperCase().slice(0,2);

  return(
    <div className="relative" ref={ref}>
      <button onClick={()=>{setOpen(!open);setView("menu");}}
        className="flex items-center gap-2 px-2.5 py-1.5 md:px-3 md:py-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all group">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-400 to-green-400 flex items-center justify-center text-black font-black text-[10px] flex-shrink-0">{initials}</div>
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-white hidden sm:block max-w-[80px] truncate">{user?.name||user?.email?.split("@")[0]}</span>
        <svg className={`w-3 h-3 text-slate-600 transition-transform flex-shrink-0 ${open?"rotate-180":""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/></svg>
      </button>

      {open&&(
        <div className="absolute right-0 top-full mt-2 w-60 md:w-64 bg-black/95 border border-white/10 backdrop-blur-2xl rounded-2xl shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-white/5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-green-400 flex items-center justify-center text-black font-black text-xs flex-shrink-0">{initials}</div>
            <div className="min-w-0">
              <p className="text-white font-black text-[10px] uppercase tracking-widest truncate">{user?.name||"Explorer"}</p>
              <p className="text-slate-500 text-[9px] truncate">{user?.email}</p>
            </div>
          </div>

          {view==="menu"&&(
            <div className="p-1.5">
              {[
                {icon:"✏️",label:"Edit Profile",     sub:"Name & email",     fn:()=>{setName(user?.name||"");setEmail(user?.email||"");setView("profile");}},
                {icon:"🔑",label:"Change Password",  sub:"Access code",      fn:()=>setView("pw")},
                {icon:"📋",label:"History",           sub:"Past scans",       fn:()=>router.push("/dashboard/history")},
                {icon:"⚙️",label:"Settings",          sub:"Preferences",      fn:()=>router.push("/dashboard/settings")},
              ].map(i=>(
                <button key={i.label} onClick={i.fn} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-all text-left group">
                  <span>{i.icon}</span>
                  <div><p className="text-[10px] font-black uppercase tracking-widest text-slate-300 group-hover:text-white">{i.label}</p><p className="text-[9px] text-slate-600">{i.sub}</p></div>
                </button>
              ))}
              <div className="border-t border-white/5 mt-1 pt-1">
                <button onClick={signOut} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-red-500/10 group text-left">
                  <span>🚪</span><p className="text-[10px] font-black uppercase tracking-widest text-slate-300 group-hover:text-red-400">Sign Out</p>
                </button>
              </div>
            </div>
          )}

          {view==="profile"&&(
            <form onSubmit={handleProfile} className="p-4 space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <button type="button" onClick={()=>setView("menu")} className="text-slate-500 hover:text-white text-[10px]">← Back</button>
                <p className="text-[10px] font-black uppercase tracking-widest text-white">Edit Profile</p>
              </div>
              <input type="text" value={name} onChange={e=>setName(e.target.value)} placeholder="NAME" className={inp}/>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="EMAIL" className={inp}/>
              {pMsg&&<p className={`text-[9px] font-black uppercase tracking-widest text-center ${pMsg.includes("✅")?"text-green-400":"text-red-400"}`}>{pMsg}</p>}
              <button type="submit" disabled={pLoad} className="w-full py-2.5 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] disabled:opacity-40">{pLoad?"Saving...":"Save Changes"}</button>
            </form>
          )}

          {view==="pw"&&(
            <form onSubmit={handlePw} className="p-4 space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <button type="button" onClick={()=>setView("menu")} className="text-slate-500 hover:text-white text-[10px]">← Back</button>
                <p className="text-[10px] font-black uppercase tracking-widest text-white">Change Password</p>
              </div>
              <input type="password" placeholder="CURRENT" value={curPw} onChange={e=>setCurPw(e.target.value)} className={inp}/>
              <input type="password" placeholder="NEW PASSWORD" value={newPw} onChange={e=>setNewPw(e.target.value)} className={inp}/>
              {pwMsg&&<p className={`text-[9px] font-black uppercase tracking-widest text-center ${pwMsg.includes("✅")?"text-green-400":"text-red-400"}`}>{pwMsg}</p>}
              <button type="submit" disabled={pwLoad||!curPw||!newPw} className="w-full py-2.5 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] disabled:opacity-40">{pwLoad?"Updating...":"Update"}</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.endsWith(".csv")) { setError("Only CSV files are accepted"); return; }
    setError(""); setLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await apiClient.post("/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
      // ✅ Redirect to analyze page with file info
      router.push(`/dashboard/analyze?file_id=${res.data.file_id}&file_name=${encodeURIComponent(res.data.file_name)}`);
    } catch (err: any) { setError(err.message ?? "Upload failed"); setLoading(false); }
  }, [router]);

  const firstName = user?.name?.split(" ")[0] || "Explorer";

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden font-sans">
      <CosmosBackground/><GlowingMoon/><DigitalSun/>
      <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center">
        <div className="w-[400px] h-[400px] rounded-full bg-cyan-500/4 blur-[100px]"/>
      </div>

      {/* Header — responsive */}
      <header className="relative z-30 h-14 md:h-16 border-b border-white/5 flex items-center justify-between px-4 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-2 md:gap-3">
          <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
            <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
            <circle cx="10" cy="17" r="3" fill="white"/><circle cx="18" cy="17" r="3" fill="white"/>
            <circle cx="10" cy="17" r="1.5" fill="black"/><circle cx="18" cy="17" r="1.5" fill="black"/>
            <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] md:tracking-[0.3em] text-slate-500">COSMOS</span>
          <span className="hidden md:block text-[9px] font-black uppercase tracking-widest text-cyan-500/40 ml-2">// TERMINAL</span>
        </div>
        <ProfileDropdown/>
      </header>

      {/* Main — responsive padding and text */}
      <main className="relative z-20 flex flex-col items-center justify-center min-h-[calc(100vh-56px)] md:min-h-[calc(100vh-64px)] px-4 md:px-6 py-8">
        <div className="text-center mb-5 md:mb-6">
          <p className="text-[8px] md:text-[9px] font-black uppercase tracking-[0.4em] md:tracking-[0.5em] text-cyan-400/60 mb-1">Main Terminal</p>
          <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-white">Hi {firstName}!</h1>
        </div>

        {/* Box — full width on mobile, max-lg on desktop */}
        <div className="w-full max-w-md md:max-w-xl bg-black/40 border border-white/8 backdrop-blur-2xl rounded-2xl shadow-2xl"
          style={{boxShadow:"0 0 60px rgba(6,182,212,0.06),0 25px 50px rgba(0,0,0,0.5)"}}>

          <div className="px-4 md:px-6 pt-5">
            <TikiComic message="Drop your CSV and I'll analyze it! 🛸"/>
          </div>

          <div className="px-4 md:px-6 pb-5 md:pb-6 space-y-3">
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                <p className="text-[9px] font-black text-red-400 uppercase tracking-widest">⚠ {error}</p>
              </div>
            )}

            {/* Drop zone */}
            <div
              onDragOver={e=>{e.preventDefault();setDragOver(true);}}
              onDragLeave={()=>setDragOver(false)}
              onDrop={e=>{e.preventDefault();setDragOver(false);const f=e.dataTransfer.files[0];if(f)handleFile(f);}}
              onClick={()=>fileInputRef.current?.click()}
              className={`w-full border border-dashed rounded-xl p-6 md:p-8 flex flex-col items-center gap-2 cursor-pointer transition-all ${
                dragOver?"border-cyan-500/60 bg-cyan-500/8":"border-white/8 hover:border-cyan-500/25 hover:bg-cyan-500/3"
              }`}
            >
              <span className="text-3xl md:text-4xl">{dragOver?"⬇️":"📂"}</span>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">
                {loading ? "Uploading..." : dragOver ? "Drop it!" : "Drag & drop your CSV"}
              </p>
              <p className="text-[9px] uppercase tracking-widest text-slate-600 text-center">
                {loading ? "Please wait..." : "or tap to browse • Max 10MB"}
              </p>
            </div>

            <input ref={fileInputRef} type="file" accept=".csv" className="hidden"
              onChange={e=>{const f=e.target.files?.[0];if(f)handleFile(f);}}/>

            <button onClick={()=>fileInputRef.current?.click()} disabled={loading}
              className="w-full py-3.5 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.01] active:scale-95 transition-all disabled:opacity-50">
              {loading ? "Uploading..." : "+ Initiate Upload"}
            </button>
          </div>
        </div>

        <button onClick={()=>router.push("/dashboard/history")}
          className="mt-5 text-[9px] font-black uppercase tracking-widest text-slate-700 hover:text-slate-400 transition-colors flex items-center gap-1.5">
          <span>📋</span> View History
        </button>
      </main>
    </div>
  );
}