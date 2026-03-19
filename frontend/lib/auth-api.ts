/**
 * lib/auth-api.ts
 *
 * All auth calls to Flask:
 *   signUp   → POST /auth/signup
 *   signIn   → POST /auth/login
 *   signOut  → POST /auth/logout
 *   getMe    → GET  /auth/me
 *
 * Google/social login is handled entirely by Better Auth on the
 * Next.js side — no Flask call needed for that flow.
 */

import apiClient from "./api-client";

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  created_at: string;
}

export interface AuthResponse {
  message: string;
  user: AuthUser;
}

// ── Sign Up ──────────────────────────────────────────────────────────────────
export async function flaskSignUp(
  email: string,
  password: string,
  name?: string
): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/auth/signup", {
    email,
    password,
    name,
  });
  return data;
}

// ── Sign In ──────────────────────────────────────────────────────────────────
export async function flaskSignIn(
  email: string,
  password: string
): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/auth/login", {
    email,
    password,
  });
  return data;
}

// ── Sign Out ─────────────────────────────────────────────────────────────────
export async function flaskSignOut(): Promise<void> {
  await apiClient.post("/auth/logout");
}

// ── Get current user (verify session is alive) ───────────────────────────────
export async function getMe(): Promise<AuthUser | null> {
  try {
    const { data } = await apiClient.get<{ user: AuthUser }>("/auth/me");
    return data.user;
  } catch {
    return null;
  }
}