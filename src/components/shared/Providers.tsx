"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

/**
 * Site-wide client providers (root layout). Readers never sign in, so the session and
 * React Query providers live in `AppProviders`, mounted only by the admin and login
 * layouts — public pages don't fetch /api/auth/session or ship that code.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <Toaster richColors position="top-center" closeButton />
    </ThemeProvider>
  );
}
