"use client";

import { useRef, useEffect } from "react";
import { authClient } from "@/utils/auth-client";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

const CosmosBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let animationFrameId: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", resize);
    resize();
    const stars = Array.from({ length: 400 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 1.5, speed: Math.random() * 0.05 + 0.01, opacity: Math.random(),
    }));
    const animate = () => {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      stars.forEach((star) => {
        ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
        ctx.beginPath(); ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2); ctx.fill();
        star.y += star.speed;
        if (star.y > canvas.height) star.y = 0;
      });
      animationFrameId = requestAnimationFrame(animate);
    };
    animate();
    return () => { cancelAnimationFrame(animationFrameId); window.removeEventListener("resize", resize); };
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

export default function HomePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/sign-in");
    }
  }, [isPending, session, router]);

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push("/sign-in");
  };

  const userName =
    session?.user?.name ||
    session?.user?.email?.split("@")[0] ||
    "Explorer";

  if (isPending || !session) {
    return (
      <div className="h-screen bg-black flex items-center justify-center relative overflow-hidden">
        <CosmosBackground />
        <GlowingMoon />
        <DigitalSun />
        <p className="z-20 text-[10px] font-black uppercase tracking-widest text-slate-500 animate-pulse">
          Connecting to cosmos...
        </p>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black text-white relative overflow-hidden">
      <CosmosBackground />
      <GlowingMoon />
      <DigitalSun />
      <main className="relative z-20 flex flex-col h-full">
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-12 backdrop-blur-md">
          <div className="tracking-[0.3em] text-[10px] font-black text-slate-500 uppercase">
            COSMOS // TERMINAL
          </div>
          <button
            onClick={handleSignOut}
            className="text-[10px] font-black uppercase text-slate-500 hover:text-white transition-colors"
          >
            Logout
          </button>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <h2 className="text-7xl font-black uppercase tracking-tighter mb-4">
            Hi {userName}!
          </h2>
          <input type="file" ref={fileInputRef} className="hidden" />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-white text-black px-10 py-5 rounded-3xl font-black uppercase tracking-widest text-xs flex items-center gap-4 hover:scale-105 transition-all shadow-xl shadow-white/5"
          >
            <Plus size={18} /> Initiate Scan
          </button>
        </div>
      </main>
    </div>
  );
}