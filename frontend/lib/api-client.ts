/**
 * lib/api-client.ts
 * 
 * Central Axios instance that talks to Flask.
 * - Automatically sends cookies (Better Auth session)
 * - Handles 401 → redirect to /sign-in
 * - Single place to change the base URL
 */

import axios from "axios";

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_FLASK_URL ?? "http://localhost:5000",
  withCredentials: true,           // send cookies on every request
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// ── Response interceptor ─────────────────────────────────────────────────────
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // If Flask returns 401, kill session and go to sign-in
    if (error.response?.status === 401 && typeof window !== "undefined") {
      window.location.href = "/sign-in";
    }
    // Surface a clean error message
    const message =
      error.response?.data?.error ??
      error.message ??
      "Something went wrong";
    return Promise.reject(new Error(message));
  }
);

export default apiClient;