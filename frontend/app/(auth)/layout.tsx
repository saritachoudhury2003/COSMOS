/**
 * app/layout.tsx
 *
 * Root layout — wraps the entire app in <AuthProvider>
 * so useAuth() works on every page.
 */

import type { Metadata } from "next";
import { AuthProvider } from "@/context/auth-context";


export const metadata: Metadata = {
  title: "COSMOS",
  description: "AI-powered data analysis platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}