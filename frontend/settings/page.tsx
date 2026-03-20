/**
 * app/dashboard/settings/page.tsx
 * Full settings page
 */
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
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

// ── Section wrapper ───────────────────────────────────────────────────────────
const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="p-6 bg-white/3 border border-white/8 rounded-2xl space-y-4">
    <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-cyan-400/80">{title}</h2>
    {children}
  </div>
);

// ── Field wrapper ─────────────────────────────────────────────────────────────
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <label className="text-[9px] font-black uppercase tracking-widest text-slate-500">{label}</label>
    {children}
  </div>
);

const inputCls = "w-full bg-white/5 border border-white/10 rounded-xl py-3.5 px-5 text-[10px] font-bold text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 tracking-widest transition-all";

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  // Profile
  const [name, setName]           = useState(user?.name || "");
  const [email, setEmail]         = useState(user?.email || "");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileLoad, setProfileLoad] = useState(false);

  // Password
  const [curPw, setCurPw]         = useState("");
  const [newPw, setNewPw]         = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg]         = useState("");
  const [pwLoad, setPwLoad]       = useState(false);

  const handleProfile = async (e: React.FormEvent) => {
    e.preventDefault(); setProfileMsg(""); setProfileLoad(true);
    try {
      await apiClient.put("/auth/profile", { name, email });
      setProfileMsg("✅ Profile updated successfully!");
    } catch (err: any) { setProfileMsg("❌ " + (err.message ?? "Failed")); }
    finally { setProfileLoad(false); }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setPwMsg("");
    if (newPw !== confirmPw) { setPwMsg("❌ Passwords do not match"); return; }
    if (newPw.length < 8)    { setPwMsg("❌ Password must be at least 8 characters"); return; }
    setPwLoad(true);
    try {
      await apiClient.post("/auth/change-password", { current_password: curPw, new_password: newPw });
      setPwMsg("✅ Password updated successfully!");
      setCurPw(""); setNewPw(""); setConfirmPw("");
    } catch (err: any) { setPwMsg("❌ " + (err.message ?? "Failed")); }
    finally { setPwLoad(false); }
  };

  const handleDeleteAllData = async () => {
    if (!confirm("Are you sure? This will delete ALL your uploaded files and analyses. This cannot be undone.")) return;
    try {
      const res = await apiClient.get("/files");
      const files = res.data.files || [];
      await Promise.all(files.map((f: any) => apiClient.delete(`/files/${f.id}`)));
      alert("All your data has been deleted.");
    } catch (err: any) { alert("Failed to delete data: " + err.message); }
  };

  const initials = (user?.name || user?.email || "?")
    .split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="min-h-screen bg-black text-white relative font-sans">
      <CosmosBackground /><GlowingMoon /><DigitalSun />

      {/* Header */}
      <header className="relative z-30 h-16 border-b border-white/5 flex items-center justify-between px-8 md:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push("/dashboard")}
            className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">
            ← Dashboard
          </button>
          <span className="text-slate-700">|</span>
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Settings</span>
        </div>
        <button onClick={signOut} className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">
          Logout
        </button>
      </header>

      <main className="relative z-20 max-w-2xl mx-auto px-6 py-10 space-y-6">

        <div className="mb-8">
          <p className="text-[9px] font-black uppercase tracking-[0.5em] text-cyan-400/70 mb-1">Account</p>
          <h1 className="text-4xl font-black uppercase tracking-tighter text-white">Settings</h1>
        </div>

        {/* Profile card */}
        <div className="flex items-center gap-4 p-5 bg-white/3 border border-white/8 rounded-2xl">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-cyan-400 to-green-400 flex items-center justify-center text-black font-black text-xl flex-shrink-0">
            {initials}
          </div>
          <div>
            <p className="text-white font-black text-sm uppercase tracking-widest">{user?.name || "Explorer"}</p>
            <p className="text-slate-500 text-[10px] mt-0.5">{user?.email}</p>
            <p className="text-[8px] text-cyan-400/50 uppercase tracking-widest mt-1">
              Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "—"}
            </p>
          </div>
        </div>

        {/* Edit profile */}
        <Section title="Edit Profile">
          <form onSubmit={handleProfile} className="space-y-4">
            <Field label="Display Name">
              <input type="text" value={name} onChange={e => setName(e.target.value)}
                placeholder="Your name" className={inputCls} />
            </Field>
            <Field label="Email Address">
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="your@email.com" className={inputCls} />
            </Field>
            {profileMsg && (
              <p className={`text-[9px] font-black uppercase tracking-widest ${profileMsg.startsWith("✅") ? "text-green-400" : "text-red-400"}`}>
                {profileMsg}
              </p>
            )}
            <button type="submit" disabled={profileLoad}
              className="px-8 py-3 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] transition-all disabled:opacity-40">
              {profileLoad ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </Section>

        {/* Change password */}
        <Section title="Change Password">
          <form onSubmit={handlePassword} className="space-y-4">
            <Field label="Current Password">
              <input type="password" value={curPw} onChange={e => setCurPw(e.target.value)}
                placeholder="••••••••" className={inputCls} />
            </Field>
            <Field label="New Password">
              <input type="password" value={newPw} onChange={e => setNewPw(e.target.value)}
                placeholder="Min 8 characters" className={inputCls} />
            </Field>
            <Field label="Confirm New Password">
              <input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)}
                placeholder="Repeat new password" className={inputCls} />
            </Field>
            {pwMsg && (
              <p className={`text-[9px] font-black uppercase tracking-widest ${pwMsg.startsWith("✅") ? "text-green-400" : "text-red-400"}`}>
                {pwMsg}
              </p>
            )}
            <button type="submit" disabled={pwLoad || !curPw || !newPw || !confirmPw}
              className="px-8 py-3 bg-white text-black rounded-xl font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] transition-all disabled:opacity-40">
              {pwLoad ? "Updating..." : "Update Password"}
            </button>
          </form>
        </Section>

        {/* Quick links */}
        <Section title="Quick Links">
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: "📊", label: "Dashboard",        path: "/dashboard" },
              { icon: "📋", label: "Analysis History", path: "/dashboard/history" },
            ].map(item => (
              <button key={item.label} onClick={() => router.push(item.path)}
                className="flex items-center gap-3 p-4 bg-white/3 border border-white/8 rounded-xl hover:border-white/15 hover:bg-white/5 transition-all text-left">
                <span className="text-xl">{item.icon}</span>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">{item.label}</span>
              </button>
            ))}
          </div>
        </Section>

        {/* Danger zone */}
        <Section title="Danger Zone">
          <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl">
            <p className="text-[10px] font-black uppercase tracking-widest text-red-400 mb-1">Delete All Data</p>
            <p className="text-[9px] text-slate-500 mb-4">Permanently delete all your uploaded files and analysis results. This cannot be undone.</p>
            <button onClick={handleDeleteAllData}
              className="px-6 py-2.5 border border-red-500/30 text-red-400 rounded-xl font-black uppercase tracking-widest text-[9px] hover:bg-red-500/10 transition-all">
              Delete All My Data
            </button>
          </div>

          <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl">
            <p className="text-[10px] font-black uppercase tracking-widest text-red-400 mb-1">Sign Out</p>
            <p className="text-[9px] text-slate-500 mb-4">Sign out of your COSMOS account on this device.</p>
            <button onClick={signOut}
              className="px-6 py-2.5 border border-red-500/30 text-red-400 rounded-xl font-black uppercase tracking-widest text-[9px] hover:bg-red-500/10 transition-all">
              Sign Out
            </button>
          </div>
        </Section>

      </main>
    </div>
  );
}