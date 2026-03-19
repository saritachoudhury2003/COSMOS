/**
 * context/auth-context.tsx
 * Fixed: sign-in redirects to /dashboard, landing page is always public
 */
"use client";

import {
  createContext, useContext, useEffect,
  useState, useCallback, ReactNode,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import { authClient } from "@/utils/auth-client";
import { flaskSignUp, flaskSignIn, flaskSignOut, getMe, AuthUser } from "@/lib/auth-api";

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signUp:          (email: string, password: string, name?: string) => Promise<void>;
  signIn:          (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut:         () => Promise<void>;
  changePassword:  (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Pages that never need a session check
const PUBLIC_PATHS = ["/", "/sign-in", "/sign-up", "/forgot-password"];

export function AuthProvider({ children }: { children: ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();
  const [user, setUser]       = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Public pages — skip Flask call entirely, render immediately
    if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
      setLoading(false);
      return;
    }
    // Protected pages — verify session
    getMe()
      .then((u) => {
        setUser(u);
        if (!u) router.replace("/sign-in");
      })
      .catch(() => router.replace("/sign-in"))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // ── Sign Up → go to dashboard ─────────────────────────────────────────────
  const signUp = useCallback(async (email: string, password: string, name?: string) => {
    const { user } = await flaskSignUp(email, password, name);
    setUser(user);
    router.push("/dashboard");
  }, [router]);

  // ── Sign In → go to dashboard ─────────────────────────────────────────────
  const signIn = useCallback(async (email: string, password: string) => {
    const { user } = await flaskSignIn(email, password);
    setUser(user);
    router.push("/dashboard");
  }, [router]);

  // ── Google ────────────────────────────────────────────────────────────────
  const signInWithGoogle = useCallback(async () => {
    await authClient.signIn.social({ provider: "google",
      callbackURL: "/dashboard" });
  }, []);

  // ── Sign Out ──────────────────────────────────────────────────────────────
  const signOut = useCallback(async () => {
    await Promise.allSettled([flaskSignOut(), authClient.signOut()]);
    setUser(null);
    router.push("/");
  }, [router]);

  // ── Change Password ───────────────────────────────────────────────────────
  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const { default: apiClient } = await import("@/lib/api-client");
    await apiClient.post("/auth/change-password", { current_password: currentPassword, new_password: newPassword });
  }, []);

  // Only show loading spinner on protected pages
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (loading && !isPublic) {
    return (
      <div className="h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <svg width="32" height="32" viewBox="0 0 28 28" fill="none">
            <ellipse cx="14" cy="18" rx="10" ry="9" fill="#4ADE80"/>
            <circle cx="10" cy="17" r="3" fill="white"/><circle cx="18" cy="17" r="3" fill="white"/>
            <circle cx="10" cy="17" r="1.5" fill="black"/><circle cx="18" cy="17" r="1.5" fill="black"/>
            <path d="M12 21C13 22 15 22 16 21" stroke="black" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 animate-pulse">
            Connecting to cosmos...
          </p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signInWithGoogle, signOut, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}